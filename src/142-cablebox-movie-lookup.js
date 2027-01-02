  // ---------------------------------------------------------------------------
  // Cable box movie lookup: which programs are movies, and their genres, from Wikidata. Every answer is saved, so a program is asked about once.
  // 14-cablebox.js returns before this file runs; its schedule calls these hoisted functions, so nothing here may sit outside them.
  // ---------------------------------------------------------------------------
  // The Movies page's genres, each from several of Wikidata's.
  function cableMovieGenres() {
    return [
      { key: 'action', name: 'Action & Adventure', wikidata: ['Q188473', 'Q319221', 'Q15712918', 'Q1535153', 'Q846544', 'Q3990883', 'Q222639', 'Q20656232', 'Q3745429'] },
      { key: 'christmas', name: 'Christmas', wikidata: ['Q28026639'] },
      { key: 'comedy', name: 'Comedy', wikidata: ['Q157443', 'Q860626', 'Q224700', 'Q108466999', 'Q761469', 'Q859369', 'Q5778924', 'Q663106', 'Q15712927', 'Q7696995', 'Q16950433', 'Q622548', 'Q1747837'] },
      { key: 'crime', name: 'Crime & Mystery', wikidata: ['Q959790', 'Q185867', 'Q1200678', 'Q19367312', 'Q496523', 'Q113485322', 'Q109733630', 'Q5035283', 'Q1332055'] },
      { key: 'drama', name: 'Drama', wikidata: ['Q130232', 'Q63214877', 'Q859369', 'Q113485322', 'Q542475', 'Q1287716', 'Q15712927'] },
      { key: 'family', name: 'Family', wikidata: ['Q1361932', 'Q2143665'] },
      { key: 'fantasy', name: 'Fantasy', wikidata: ['Q157394', 'Q1957385', 'Q794912'] },
      { key: 'horror', name: 'Horror', wikidata: ['Q200092', 'Q1065444', 'Q1342372', 'Q31888058', 'Q2137852', 'Q10663882', 'Q3072049', 'Q853630', 'Q109629396', 'Q5769663', 'Q224700', 'Q108466999',
        'Q43911809', 'Q109626272', 'Q18355406', 'Q114413232', 'Q909586', 'Q604725', 'Q5258881', 'Q12767035', 'Q5769589', 'Q123291714', 'Q102260466', 'Q1332055', 'Q12049743', 'Q1747837'] },
      { key: 'musical', name: 'Musical', wikidata: ['Q842256'] },
      { key: 'romance', name: 'Romance', wikidata: ['Q1054574', 'Q860626', 'Q12049743'] },
      { key: 'scifi', name: 'Sci-Fi', wikidata: ['Q471839', 'Q1065444', 'Q10663882', 'Q1341051', 'Q20443008', 'Q2447078', 'Q761469', 'Q5366020', 'Q174526', 'Q24925', 'Q4292083', 'Q858784', 'Q20656232', 'Q1077883'] },
      { key: 'western', name: 'Western', wikidata: ['Q172980', 'Q4836991', 'Q212781', 'Q491158', 'Q775169'] },
    ];
  }
  // What a program is looked up by: its IMDb ID, else its title and year; '' for one that can't be a movie.
  function cableMovieKey(channel, item, detail) {
    const MIN_MINUTES = 40;
    const minutes = ((item.outS || item.duration) - (item.inS || 0)) / 60;
    if (!(minutes >= MIN_MINUTES)) return '';
    if (/^tt\d+$/.test(detail.imdbId)) return detail.imdbId;
    const isRecording = channel.family === 'rewind' || item.offAir === true;   // holds several shows
    const year = item.year || detail.year;
    return !isRecording && year && typeof item.title === 'string' ? item.title + '\n' + year : '';
  }
  function createCableMovieLookup({ getJSON, answered, unavailable = 'Cable box movies' }) {
    const SAVED_AS = 'cableBoxMovies';   // { key: its Wikidata genres, or 0 for a program that is no film }
    const SERVICE = 'https://query.wikidata.org/sparql?format=json&query=';
    const IDS_AT_ONCE = 100, TITLES_AT_ONCE = 60;
    const PAUSE_MS = 1500, RETRY_MS = 10000, ANSWER_WAIT_MS = 60000, TRIES = 3;
    const isImdbId = key => /^tt\d+$/.test(key);
    const idOf = ({ value }) => value.split('/').pop();

    function savedAnswers() {
      try {
        const saved = GM_getValue(SAVED_AS, null);
        if (!saved || typeof saved !== 'object' || Array.isArray(saved)) return {};
        const isAnswer = answer => answer === 0 || (Array.isArray(answer) && answer.every(genre => /^Q\d+$/.test(genre)));
        return Object.fromEntries(Object.entries(saved).filter(([, answer]) => isAnswer(answer)));
      } catch (e) { return {}; }
    }
    let answers = savedAnswers();
    function save(found) {
      answers = { ...savedAnswers(), ...answers, ...found };   // another tab may have saved some meanwhile
      try { GM_setValue(SAVED_AS, answers); }
      catch (e) { console.warn('[delve] could not save which programs are movies', e); }
    }

    const FILM_AND_GENRE = '?film wdt:P31/wdt:P279* wd:Q11424. OPTIONAL { ?film wdt:P136 ?genre }';
    function queryFor(keys) {
      if (isImdbId(keys[0])) {
        return 'SELECT DISTINCT ?id ?genre WHERE { VALUES ?id {' + keys.map(key => '"' + key + '"').join(' ') + '} ?film wdt:P345 ?id. ' + FILM_AND_GENRE + ' }';
      }
      const titles = [...new Set(keys.map(key => key.split('\n')[0]))].map(title => JSON.stringify(title) + '@en').join(' ');
      return 'SELECT DISTINCT ?title ?year ?genre WHERE { VALUES ?title {' + titles + '} ?film rdfs:label ?title; wdt:P577 ?date. BIND(YEAR(?date) AS ?year) ' + FILM_AND_GENRE + ' }';
    }
    async function ask(keys) {
      const { results } = await cableWithinTime(getJSON(SERVICE + encodeURIComponent(queryFor(keys))), ANSWER_WAIT_MS);
      const found = Object.fromEntries(keys.map(key => [key, 0]));
      for (const { id, title, year, genre } of results.bindings) {
        const key = id ? id.value : title.value + '\n' + year.value;
        if (!(key in found)) continue;   // the same title in another year
        found[key] = [...new Set([...(found[key] || []), ...(genre ? [idOf(genre)] : [])])].filter(each => /^Q\d+$/.test(each));
      }
      return found;
    }

    const waiting = new Set();
    let isAsking = false, gaveUp = false;
    function nextKeys() {
      const keys = [...waiting], ids = keys.filter(isImdbId);
      return ids.length ? ids.slice(0, IDS_AT_ONCE) : keys.slice(0, TITLES_AT_ONCE);
    }
    const pause = ms => new Promise(resolve => setTimeout(resolve, ms));
    async function askAll() {
      isAsking = true;
      await pause(0);   // the channels read together are asked about together
      for (let failures = 0; waiting.size && !gaveUp;) {
        const keys = nextKeys();
        try {
          save(await ask(keys));
          keys.forEach(key => waiting.delete(key));
          failures = 0;
          answered();
          if (waiting.size) await pause(PAUSE_MS);
        } catch (e) {
          failures++;
          gaveUp = failures === TRIES;
          if (gaveUp) console.warn('[delve] query.wikidata.org not answering; ' + unavailable + ' unavailable for some programs');
          else await pause(RETRY_MS);
        }
      }
      isAsking = false;
      answered();
    }
    function find(keys) {
      if (gaveUp) return;
      keys.filter(key => key && !Object.hasOwn(answers, key)).forEach(key => waiting.add(key));
      if (waiting.size && !isAsking) askAll();
    }
    // The keys of cableMovieGenres() for a movie, false for another program, and null until known.
    function genresOf(key) {
      if (!key) return false;
      if (!Object.hasOwn(answers, key)) return null;
      const known = answers[key];
      return known !== 0 && cableMovieGenres().filter(({ wikidata }) => known.some(genre => wikidata.includes(genre))).map(genre => genre.key);
    }
    return { find, genresOf, isAsking: () => isAsking };
  }

