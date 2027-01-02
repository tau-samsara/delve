  // ---------------------------------------------------------------------------
  // Cable box Series Titles (a line in Guide Setup, off unless turned on): every screen with programs shows a program's series as its
  // title, and puts the episode's name, season and number before its description: "Yass Queen," S7/Ep20, ... Also every screen's description.
  // 14-cablebox.js returns before this file runs; it calls these hoisted functions, so nothing here may sit outside them.
  // ---------------------------------------------------------------------------
  // A title's possible splits, by the ways the site writes them: "Series: Episode", "Series — Episode", "Series - Episode".
  function cableTitleSplits(title) {
    const splitsAt = mark => [...title.matchAll(mark)].map(({ index, 0: { length } }) => ({ series: title.slice(0, index), episode: title.slice(index + length) }));
    const [atDash] = splitsAt(/ \u2014 /g);
    return (atDash ? [atDash] : [...splitsAt(/: /g), ...splitsAt(/ - /g).map(split => ({ ...split, onlyIfShared: true }))]).filter(({ series, episode }) => series && episode);
  }
  // "Episode (Series)" and "Episode (Series, Edition)"; not a year, a part, a print or a cut.
  function cableSeriesInBrackets(title) {
    const [, episode, series, edition] = /^(.+) \(([^(),]+)(?:, ([^()]+))?\)$/.exec(title) || [];
    if (!series || /\d|^Part\b|\b(Print|Cut)$/.test(series)) return null;
    return { series, episode: episode + (edition ? ' (' + edition + ')' : ''), isDated: /\d/.test(edition) };
  }
  // Channels that air a single show whose name their titles leave out.
  function cableChannelSeries(channelId) {
    return { 'happy-trees': 'The Joy of Painting', 'computer-chronicles': 'Computer Chronicles' }[channelId] || '';
  }
  // The same for a series, or an episode's title, as two channels write it.
  function cableSeriesKey(name) { return cablePlainWords(name).trim(); }
  // One line-up's titles -> { title, series, episode, number, episodes }; series is '' for a title that stays whole, episodes are its series' entries.
  function cableSeriesByTitle(items, details, { isRewind, isMovie, channelSeries }) {
    const titles = new Set(items.map(item => item.title).filter(title => typeof title === 'string'));
    const countBySeries = foundSeries => foundSeries.reduce((counts, series) => counts.set(series, (counts.get(series) || 0) + 1), new Map());
    const timesInFront = countBySeries([...titles].flatMap(title => cableTitleSplits(title).map(({ series }) => series)));
    const timesInBrackets = countBySeries([...titles].filter(title => !cableTitleSplits(title).length).map(cableSeriesInBrackets)
      .filter(found => found && !found.isDated).map(({ series }) => series));
    function splitOf(title, siteSeries, looksLikeMovie) {
      if (channelSeries) return { series: channelSeries, episode: title };
      if (siteSeries && title.startsWith(siteSeries + ': ')) return { series: siteSeries, episode: title.slice(siteSeries.length + 2) };
      const splits = cableTitleSplits(title);
      const shared = splits.filter(({ series, episode }) => timesInFront.get(series) > 1 && !/^Part \w+$/.test(episode));
      if (shared.length) return shared[shared.length - 1];   // "Star Trek: Voyager", not "Star Trek"
      const inBrackets = cableSeriesInBrackets(title);
      if (inBrackets && timesInBrackets.get(inBrackets.series) > 1) return inBrackets;
      return (!looksLikeMovie && splits.find(({ onlyIfShared }) => !onlyIfShared)) || { series: '', episode: '' };
    }
    const byTitle = new Map(), bySeries = new Map(), rewindTitles = new Set(items.filter(isRewind).map(item => item.title));
    items.forEach((item, index) => {
      if (!titles.has(item.title)) return;
      const detail = details[index] || {}, known = byTitle.get(item.title);
      if (rewindTitles.has(item.title)) byTitle.set(item.title, { title: item.title, series: '', episode: '', number: '', episodes: [] });
      else if (!known) {
        const { series, episode } = splitOf(item.title, typeof item.show === 'string' ? item.show : '', isMovie(item, detail));
        const episodes = series ? bySeries.get(series) || [] : [];
        const entry = { title: item.title, series, episode, number: cableEpisodeNumber(item, detail, !!series), episodes };
        byTitle.set(item.title, entry);
        if (series) bySeries.set(series, episodes);
        if (series) episodes.push(entry);
      } else if (known.number !== cableEpisodeNumber(item, detail, !!known.series)) known.number = '';   // several episodes share the title
    });
    return byTitle;
  }
  // "S7/Ep20" from the site's details. Some of those are wrong; '' for an air date, a number the tape's file name contradicts, or a dated tape's or film's place in its set.
  function cableEpisodeNumber(item, { season, episode }, hasSeries) {
    const hasSeason = Number.isInteger(season), hasEpisode = Number.isInteger(episode);
    if (hasSeason && season >= 1900) return '';
    const [, fileSeason, fileEpisode] = /(?:^|[^a-z])s(\d+) ?e(\d+)/i.exec(item.file || item.mp4 || '') || [];
    if (fileSeason && ((hasSeason && season !== Number(fileSeason)) || (hasEpisode && episode !== Number(fileEpisode)))) return '';
    const minutes = ((item.outS || item.duration) - (item.inS || 0)) / 60;
    if (!hasSeason && (/\d\)$/.test(item.title) || (!hasSeries && minutes >= 60))) return '';
    return [hasSeason && 'S' + season, hasEpisode && 'Ep' + episode].filter(Boolean).join('/');
  }
  // '"Yass Queen," S7/Ep20,', for the beginning of a description.
  function cableEpisodeLead({ episode, number }) {
    const quoted = name => (/^["\u201c]/.test(name) ? name + ',' : /[.!?]$/.test(name) ? '"' + name + '"' : '"' + name + ',"');
    return [episode && quoted(episode), number && number + ','].filter(Boolean).join(' ');
  }
  function createCableSeriesTitles({ schedule, isOn }) {
    // { title, lead }: what to show as the title, and what goes before the description ('' for nothing); `always` also with the setting off.
    function shown(channel, title, onFound, always = false) {
      const found = (always || isOn()) && schedule.programSeries(channel, title, onFound);
      if (!found) return { title, lead: '' };
      return { title: found.series || title, lead: cableEpisodeLead(found) };
    }
    // A title's series, from the channel's current line-up, or an older or later one that has it; null until found.
    function find(channel, title, onFound) {
      const byTitle = schedule.channelSeries(channel, onFound);
      return (byTitle && byTitle.get(title)) || schedule.programSeries(channel, title, onFound);
    }
    // Showings, { title, channel, program }, with each series once: its earliest showing, with the series as `series`. As they are with the setting off.
    function eachSeriesOnce(showings, onFound) {
      if (!isOn()) return showings;
      const seriesByKey = new Map(), withoutSeries = [];
      for (const showing of showings) {
        const series = seriesOf(showing, onFound), key = cableSeriesKey(series), known = seriesByKey.get(key);
        if (!series) withoutSeries.push(showing);
        else if (!known || showing.program.start < known.program.start) seriesByKey.set(key, { ...showing, series });
      }
      return [...withoutSeries, ...seriesByKey.values()];
    }
    function seriesOf({ channel, title }, onFound) {
      if (!schedule.channelSeries(channel, onFound)) return '';   // one request for the channel, not one for each title
      const found = find(channel, title, onFound);
      return found ? found.series : '';
    }
    return { shown, find, eachSeriesOnce };
  }
  // "Ann Hill, Bob Reyes, (1986), A night watchman finds a strange tape. (Directed by Carla Stone, 90 Mins.)", after an episode's lead.
  function cableDescription(lead, { item = {}, year, description, stars = [], director }, { allStars = false } = {}) {
    const names = allStars ? stars : stars.slice(0, 2), minutes = cableProgramMinutes(item);
    const beginning = [lead, ...names.map(name => name + ','), year && '(' + year + '),', description].filter(Boolean).join(' ').replace(/,("?)$/, '$1');
    const credits = [director && 'Directed by ' + director, minutes && minutes + (minutes === 1 ? ' Min' : ' Mins')].filter(Boolean).join(', ');
    return [beginning, credits && '(' + credits + '.)'].filter(Boolean).join(' ');
  }
  // 0 when the site doesn't say.
  function cableProgramMinutes({ inS, outS, duration }) {
    const seconds = (outS || duration) - (inS || 0);
    return seconds > 0 ? Math.max(1, Math.round(seconds / 60)) : 0;
  }
