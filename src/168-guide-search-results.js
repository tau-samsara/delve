  // ---------------------------------------------------------------------------
  // What Search (167) finds: channels by name or number; series and programs of the next 14 days by title; people by name; programs by a
  // word in their description; and movies by genre. Series, people and descriptions come from every channel's line-up, read after the listings.
  // Hoisted functions only: 14-cablebox.js returns before this file runs.
  // ---------------------------------------------------------------------------
  // `changed` is called when more can be found.
  function createGuideSearchResults({ changed }) {
    const AHEAD_MS = cableListingsAheadMs(), KEPT_MS = 10 * 60 * 1000;
    let channels = [], programs = [], people = new Map(), series = new Map();   // each holds results, known by their `kind`
    let readAt = 0, siteListings = null, isReadingMovies = false;
    let programStatus = 'loading', detailStatus = 'loading';   // or 'known' or 'unknown'
    const movies = createCableMovieLookup({ getJSON, answered: changed, unavailable: 'Search of movies' });

    // The channels can be found while the programs are still being read, and those before their details.
    async function read() {
      if (programStatus === 'known' && Date.now() - readAt < KEPT_MS) return;
      programStatus = detailStatus = 'loading';
      programs = []; people = new Map(); series = new Map();
      const now = readAt = Date.now(), isCurrent = () => readAt === now;
      try {
        siteListings = siteListings || createCableSiteListings();
        const reading = siteListings.read(now, now + AHEAD_MS);
        reading.catch(() => {});   // handled below, after the line-up
        const onAir = (await getLineup()).channels.filter(({ comingSoon, dial }) => !comingSoon && Number.isInteger(dial)).sort((a, b) => a.dial - b.dial);
        if (!isCurrent()) return;
        channels = onAir.map(channel => ({ kind: 'channel', channel, words: cablePlainWords(cableChannelNumber(channel) + ' ' + channel.name) }));
        changed();
        const listings = await reading;
        if (!isCurrent()) return;
        programs = onAir.flatMap(channel => programsOn(channel, listings[channel.id] || []));
        programStatus = 'known';
      } catch (err) {
        console.warn('[delve] spelunkr.tv listings not available; Search of programs unavailable', err);
        if (!isCurrent()) return;
        programStatus = 'unknown';
      }
      changed();
      if (programStatus !== 'known') return;
      const areRead = await readDetails();
      if (!isCurrent()) return;
      groupPrograms();
      detailStatus = areRead ? 'known' : 'unknown';
      if (isReadingMovies) readMovies();
      changed();
    }
    function programsOn(channel, listings) {
      return [...showingsByProgram(listings)].map(([key, showings]) => {
        const title = key.split('\n')[0];
        return { kind: 'program', channel, key, title, showings, words: cablePlainWords(title), descriptionWords: '', names: [], series: '', episode: '', number: '', movieKey: '' };
      });
    }

    // False when a channel's could not be read.
    async function readDetails() {
      let firstError = null;
      await Promise.all(channels.map(({ channel }) => addDetails(channel, programs.filter(program => program.channel === channel)).catch(err => { firstError = firstError || err; })));
      if (firstError) console.warn('[delve] data.spelunkr.tv line-up not loaded; Search of series, people and descriptions unavailable for some channels', firstError);
      return !firstError;
    }
    // From the line-up in effect, and for programs it lacks, the ones that start later.
    async function addDetails(channel, channelPrograms) {
      const now = Date.now(), [current, ...others] = orderedVersions(channel), titlesFound = new Map();
      let missing = channelPrograms;
      for (const version of [current, ...others.filter(({ effectiveAtMs }) => effectiveAtMs > now)]) {
        if (!missing.length || !version) break;
        const { m: lineup, d: details } = await getVersion(version);
        const found = detailsByProgram(channel, lineup.items || [], details.items || []);
        found.forEach((detail, key) => { if (!titlesFound.has(key)) titlesFound.set(key, detail); });
        missing = missing.filter(program => !(found.has(program.key) && Object.assign(program, found.get(program.key))));
      }
      missing.forEach(program => Object.assign(program, titlesFound.get(cableProgramKey({ title: program.title }))));   // another tape with its title
    }
    // Under cableProgramKey() with the tape, and without it for the first with that title.
    function detailsByProgram(channel, items, details) {
      const found = new Map(), seriesByTitle = cableLineupSeries(channel, items, details);
      items.forEach((item, index) => {
        if (typeof item.title !== 'string') return;
        const detail = details[index] || {}, { series: name, episode, number } = seriesByTitle.get(item.title);
        const facts = {
          descriptionWords: typeof detail.description === 'string' ? ' ' + cablePlainWords(detail.description) : '',
          names: cableCreditedNames(detail), series: name, episode, number, movieKey: cableMovieKey(channel, item, detail),
        };
        for (const key of [cableProgramKey({ title: item.title, tape: cableProgramTape(item) }), cableProgramKey({ title: item.title })]) {
          if (!found.has(key)) found.set(key, facts);
        }
      });
      return found;
    }
    function groupPrograms() {
      const add = (groups, kind, name, program) => {
        const key = cableSeriesKey(name);
        if (!key) return;
        if (!groups.has(key)) groups.set(key, { kind, name, words: ' ' + key, programs: [] });
        groups.get(key).programs.push(program);
      };
      programs.forEach(program => {
        if (program.series) add(series, 'series', program.series, program);
        program.names.forEach(name => add(people, 'person', name, program));
      });
    }

    const nextShowing = ({ showings }) => showings.find(({ end }) => end > Date.now());
    const isShownChannel = ({ channel }) => !(settings.hideChannelsOn && isHiddenChannel(channel.id));
    function isInGenre({ movieKey }, genre) {
      const genres = movies.genresOf(movieKey);
      return !!genres && (genre === 'all' || genres.includes(genre));
    }
    // `filter` is '' for everything, 'series' for series alone, 'all' for every movie, or a key of cableMovieGenres().
    function find(text, filter) {
      const isSeriesOnly = filter === 'series', genre = isSeriesOnly ? '' : filter;
      const wanted = cablePlainWords(text).trim(), typedWords = wanted.split(' ').map(word => ' ' + word);
      const nothing = { channels: [], series: [], people: [], titled: [], described: [] };
      if (!wanted && !filter) return nothing;
      const hasTypedWords = words => !!wanted && typedWords.every(word => words.includes(word));
      const listed = list => list.filter(program => isShownChannel(program) && nextShowing(program) && (!genre || isInGenre(program, genre)))
        .sort((a, b) => nextShowing(a).start - nextShowing(b).start);
      const matchingGroups = (groups, matches, fewest) => [...groups.values()].filter(matches).filter(group => {
        const groupPrograms = listed(group.programs);
        group.channelCount = new Set(groupPrograms.map(({ channel }) => channel)).size;
        group.listed = eachTitleOnce(groupPrograms);
        return group.listed.length >= fewest;
      }).sort((a, b) => a.words.localeCompare(b.words));

      const foundSeries = genre ? [] : matchingGroups(series, ({ words }) => words.includes(wanted), 2);
      foundSeries.forEach(group => { group.listed = cableSortedEpisodes(group.listed); });
      if (isSeriesOnly) return { ...nothing, series: foundSeries };
      const inFoundSeries = new Set(foundSeries.flatMap(group => group.programs));
      const others = programs.filter(program => !inFoundSeries.has(program)), hasTitle = ({ words }) => words.includes(wanted);
      return {
        channels: genre ? [] : channels.filter(result => result.words.includes(wanted) && isShownChannel(result)),
        series: foundSeries,
        people: matchingGroups(people, ({ words }) => hasTypedWords(words), 1),
        titled: listed(others.filter(hasTitle)),
        described: listed(others.filter(program => !hasTitle(program) && hasTypedWords(program.descriptionWords))),
      };
    }
    // Its earliest showing.
    function eachTitleOnce(soonestFirst) {
      const byTitle = new Map();
      soonestFirst.forEach(program => {
        const key = cableSeriesKey(program.title);
        if (!byTitle.has(key)) byTitle.set(key, program);
      });
      return [...byTitle.values()];
    }

    // Wikidata is asked only once a genre is chosen.
    function readMovies() {
      isReadingMovies = true;
      if (detailStatus !== 'loading') movies.find(programs.map(({ movieKey }) => movieKey));
    }
    // 'loading', 'known', or 'unknown' when some programs could not be checked.
    function movieStatus() {
      if (programStatus === 'known' && (detailStatus === 'loading' || movies.isAsking())) return 'loading';
      return detailStatus === 'known' && programs.every(({ movieKey }) => movies.genresOf(movieKey) !== null) ? 'known' : 'unknown';
    }
    function playingOn(channel) {
      const now = Date.now(), isOn = ({ start, end }) => start <= now && end > now;
      return programs.find(program => program.channel === channel && program.showings.some(isOn));
    }
    return { read, find, readMovies, nextShowing, playingOn, programStatus: () => programStatus, detailStatus: () => detailStatus, movieStatus };
  }
