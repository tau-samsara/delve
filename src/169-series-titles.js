  // ---------------------------------------------------------------------------
  // Series titles: wherever the site shows a program, its series is the title, and the episode's name, season and number come
  // before its description, as in the Cable box. The site's own text is kept on each changed text node, for the features that
  // look programs up by title. Hoisted functions only: 14-cablebox.js returns before this file runs; started by 62-start.js.
  // ---------------------------------------------------------------------------
  function siteNodeText(node) {
    const kept = node.delveSiteText;
    return kept && kept.shown === node.data ? kept.site : node.data;   // the site may have rewritten it since
  }
  // An element's own text: the last piece, after "NOW: " or a year.
  function textNodeIn(element) { return element ? [...element.childNodes].filter(node => node.nodeType === 3 && node.data.trim()).pop() : undefined; }
  // The title the site wrote in an element, whatever Series titles shows there.
  function siteTitleIn(element) {
    const node = textNodeIn(element);
    return node ? siteNodeText(node).trim() : '';
  }

  function startSeriesTitles() {
    const REREAD_MS = 3600e3, RETRY_MS = 60e3, MOST_AT_ONCE = 4;
    const addressChannel = () => decodeURIComponent(location.pathname.split('/')[1] || '');
    const ownChannel = block => block.dataset.channel;
    const DELVE_ROWS = ':not(.delve-prog-links, .delve-tape-save-row)';
    const PLACES = [
      { block: '.app--guide .stage-info-col .guide-info-now', title: '.guide-info-now-title', description: '.guide-info-now-desc' + DELVE_ROWS, channelOf: highlightedChannel },
      { block: '.app--guide .guide-info-upcoming-item', title: '.guide-info-upcoming-title', channelOf: highlightedChannel },
      { block: '.app--watch .stage-player-info > .player-info-current', title: '.player-info-title', description: '.player-info-desc' + DELVE_ROWS, channelOf: addressChannel },
      { block: '.app--watch .stage-player-header', title: '.player-now-playing', channelOf: addressChannel },
      { block: '.app--watch .player-upcoming-item', title: '.player-upcoming-title', channelOf: addressChannel },
      { block: '.scard[data-channel]', title: '.scard-title', description: '.scard-desc', channelOf: ownChannel },
      // A channel's schedule: beside the player, and on its own page.
      { block: '.gs-cell', title: '.gs-title', channelOf: addressChannel },
      { block: '.sched-box', title: '.sched-box-title', description: '.sched-line', channelOf: addressChannel },
      { block: '.sched-row', title: '.sched-prog', description: '.sched-line', channelOf: addressChannel },
      // The guide, and the /schedule page's grid.
      { block: '.tv-grid .grid-row[data-channel] .grid-program', title: '.grid-program-title', channelOf: rowChannel },
      { block: '.sgrid-row[data-channel] .sgrid-cell', title: '.sgrid-cell-t', channelOf: rowChannel },
    ];

    // Only the rows on or near the screen have their channel's line-up read.
    const seenChannels = new Set(), watchedRows = new WeakSet();
    const rowWatcher = typeof IntersectionObserver === 'undefined' ? null : new IntersectionObserver(entries => {
      const inView = entries.filter(({ isIntersecting }) => isIntersecting);
      inView.forEach(({ target }) => { rowWatcher.unobserve(target); seenChannels.add(target.dataset.channel); });
      if (inView.length) ensure();
    }, { rootMargin: '50% 0px' });
    function rowChannel(cell) {
      const row = cell.closest('[data-channel]'), id = row.dataset.channel;
      if (!rowWatcher || seenChannels.has(id)) return id;
      if (!watchedRows.has(row)) { watchedRows.add(row); rowWatcher.observe(row); }
      return '';
    }

    const channels = new Map();   // id -> { titles: Map(title -> { series, lead }), files, readAt, isReading }
    const waiting = [];
    let readingCount = 0, hasWarned = false;
    function titlesOf(channelId) {
      if (!channels.has(channelId)) channels.set(channelId, { titles: new Map(), files: '', readAt: -Infinity, isReading: false });
      const channel = channels.get(channelId);
      if (!channel.isReading && Date.now() - channel.readAt >= REREAD_MS) {
        channel.isReading = true;
        waiting.push(channelId);
        readNext();
      }
      return channel.titles;
    }
    function readNext() {
      if (!waiting.length || readingCount >= MOST_AT_ONCE) return;
      const channelId = waiting.shift(), channel = channels.get(channelId);
      readingCount++;
      readTitles(channelId, channel)
        .then(() => { channel.readAt = Date.now(); })
        .catch(err => {
          channel.readAt = Date.now() - REREAD_MS + RETRY_MS;
          if (!hasWarned) console.warn('[delve] data.spelunkr.tv line-up not loaded; Series titles unavailable for some channels', err);
          hasWarned = true;
        })
        .then(() => {
          channel.isReading = false;
          readingCount--;
          ensure();
          readNext();
        });
    }
    // From the line-up in effect, then the ones that start later.
    async function readTitles(channelId, channel) {
      const listed = ((await getLineup()).channels || []).find(({ id }) => id === channelId);
      if (!listed) return;   // the tapes' own channel
      const now = Date.now(), [current, ...others] = orderedVersions(listed);
      const versions = [current, ...others.filter(({ effectiveAtMs }) => effectiveAtMs > now)].filter(Boolean);
      const files = versions.map(({ manifest }) => manifest).join('\n');
      if (files === channel.files) return;
      const titles = new Map();
      for (const version of versions) {
        const { m: lineup, d: details } = await getVersion(version);
        cableLineupSeries(listed, lineup.items || [], details.items || []).forEach((entry, title) => {
          if (!titles.has(title)) titles.set(title, { series: entry.series, lead: cableEpisodeLead(entry) });
        });
      }
      Object.assign(channel, { titles, files });
    }

    const changedNodes = new Set();
    function setText(node, site, shown) {
      if (node.data !== shown) node.data = shown;
      if (shown === site) { delete node.delveSiteText; changedNodes.delete(node); return; }
      node.delveSiteText = { site, shown };
      changedNodes.add(node);
    }
    function showSeries(block, { title, description, channelOf }) {
      const titleNode = textNodeIn(block.querySelector(title));
      const channelId = titleNode && channelOf(block);
      if (!channelId) return;
      const siteTitle = siteNodeText(titleNode), found = titlesOf(channelId).get(siteTitle.trim()) || { series: '', lead: '' };
      const descriptionNode = description && textNodeIn(block.querySelector(description));
      const losesEpisode = !!description && !descriptionNode;   // no description to put it in: the title stays whole
      setText(titleNode, siteTitle, (!losesEpisode && found.series) || siteTitle);
      if (!descriptionNode) return;
      const siteDescription = siteNodeText(descriptionNode);
      setText(descriptionNode, siteDescription, found.lead ? siteDescription.replace(/^\s*/, space => space + found.lead + ' ') : siteDescription);
    }

    function ensure() {
      if (!settings.seriesTitles) {
        changedNodes.forEach(node => { const site = siteNodeText(node); setText(node, site, site); });
        return;
      }
      changedNodes.forEach(node => { if (!node.isConnected) changedNodes.delete(node); });
      PLACES.forEach(place => document.querySelectorAll(place.block).forEach(block => showSeries(block, place)));
    }
    return { ensure };
  }
