  // ---------------------------------------------------------------------------
  // Program information: IMDb / Internet Archive links on the site's program card and in its "now playing" blocks, and a click on
  // the playing program or one that already aired opens the site's card instead of tuning the channel.
  // ---------------------------------------------------------------------------
  const DATA_BASE = 'https://data.spelunkr.tv/';
  function getJSON(url) {
    return fetch(url)
      .then(r => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
      .catch(err => {
        if (typeof GM_xmlhttpRequest !== 'function') throw err;
        return new Promise((resolve, reject) => GM_xmlhttpRequest({
          method: 'GET', url, responseType: 'json',
          onload: r => {
            if (r.status >= 300) return reject(new Error('HTTP ' + r.status));
            try { resolve(typeof r.response === 'string' ? JSON.parse(r.response) : r.response); }
            catch (e) { reject(e); }
          },
          onerror: reject,
        }));
      });
  }
  const LINEUP_KEPT_MS = 10 * 60 * 1000;
  const dataCache = { lineup: null, lineupAt: 0, versions: new Map() };   // versions: manifest path -> { files, usedAt }
  function getLineup() {
    if (dataCache.lineup && Date.now() - dataCache.lineupAt < LINEUP_KEPT_MS) return dataCache.lineup;
    dataCache.lineupAt = Date.now();
    dataCache.lineup = getJSON(DATA_BASE + 'lineup.json').catch(e => { dataCache.lineup = null; throw e; });
    return dataCache.lineup;
  }
  function getVersion(v) {
    const key = v.manifest, { versions } = dataCache, now = Date.now();
    versions.forEach(({ usedAt }, path) => { if (path !== key && now - usedAt >= LINEUP_KEPT_MS) versions.delete(path); });
    if (!versions.has(key)) {
      const files = Promise.all([getJSON(DATA_BASE + v.manifest), getJSON(DATA_BASE + v.details)])
        .then(([m, d]) => ({ m, d }))
        .catch(e => { versions.delete(key); throw e; });
      versions.set(key, { files });
    }
    const version = versions.get(key);
    version.usedAt = now;
    return version.files;
  }
  const KEPT_PROGRAMS = 50;
  function keepProgram(map, key, value) {
    map.set(key, value);
    if (map.size > KEPT_PROGRAMS) map.delete(map.keys().next().value);   // the oldest
  }
  function orderedVersions(ch) {
    const now = Date.now();
    const eff = v => (v.effectiveAtMs <= now ? 0 : 1);
    return (ch.versions || []).slice().sort((a, b) => eff(a) - eff(b) || b.v - a.v);
  }
  // Find the playlist item behind a guide cell. Returns { ch, item, detail }.
  async function findProgram(channelId, title, durSec) {
    if (channelId === TAPES_CHANNEL_ID) {
      const tape = tapes.find(t => t.item.title === title && Math.abs(t.item.duration - durSec) <= 1) || tapes.find(t => t.item.title === title);
      const ch = { id: TAPES_CHANNEL_ID, name: 'TAPES', description: 'Your checked-out tapes, one after another.' };
      return { ch, item: tape ? tape.item : null, detail: tape ? tape.detail || {} : null };
    }
    const lineup = await getLineup();
    const ch = (lineup.channels || []).find(c => c.id === channelId);
    if (!ch) return { ch: null, item: null, detail: null };
    for (const v of orderedVersions(ch)) {
      const { m, d } = await getVersion(v);
      const hits = [];
      m.items.forEach((it, i) => { if (it.title === title) hits.push(i); });
      if (hits.length) {
        let idx = hits.find(i => Math.abs(m.items[i].duration - durSec) <= 1);
        if (idx === undefined) idx = hits[0];
        return { ch, item: m.items[idx], detail: (d.items || [])[idx] || {} };
      }
    }
    return { ch, item: null, detail: null };
  }

  function el(tag, cls, text) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }
  const warnedMissing = new Set();
  function warnMissing(selector, unavailableFeature) {
    const message = selector + ' not found; ' + unavailableFeature + ' unavailable';
    if (warnedMissing.has(message)) return;
    warnedMissing.add(message);
    console.warn('[delve] ' + message);
  }
  const fmtDur = sec => {
    const m = Math.round(sec / 60);
    return m >= 60 ? Math.floor(m / 60) + 'h ' + String(m % 60).padStart(2, '0') + 'm' : m + ' min';
  };
  const highlightedChannel = () => {
    const hl = document.querySelector(':is(.app--guide, .app--watch:not(.app--channel)) .grid-row.highlighted');
    return hl ? hl.dataset.channel : null;
  };
  // Small pixel icons in the site's crisp style: external-link arrow, copy, and copy check.
  const ICONS = {
    external: '<path d="M0 2h5v1H1v8h8V7h1v5H0zM7 0h5v5h-1V1H7zM5 6h1v1H5zM6 5h1v1H6zM7 4h1v1H7zM8 3h1v1H8zM9 2h1v1H9z"/>',
    copy: '<path d="M4 4h8v8H4z"/><path d="M0 0h8v2H2v6H0z"/>',
    check: '<path d="M1 6h2v2H1zM3 8h2v2H3zM5 6h2v2H5zM7 4h2v2H7zM9 2h2v2H9z"/>',
  };
  function icon(name) {
    const t = document.createElement('template');
    t.innerHTML = '<svg class="delve-icon" width="12" height="12" viewBox="0 0 12 12" shape-rendering="crispEdges" fill="currentColor" aria-hidden="true">' + ICONS[name] + '</svg>';
    return t.content.firstChild;
  }
  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) return navigator.clipboard.writeText(text);
    return new Promise((resolve, reject) => {
      const ta = document.createElement('textarea');
      ta.value = text; ta.style.cssText = 'position:fixed;opacity:0';
      document.body.append(ta); ta.select();
      try { document.execCommand('copy') ? resolve() : reject(new Error('copy failed')); } catch (e) { reject(e); }
      ta.remove();
    });
  }
  // One link: label + "opens in a new tab" arrow, then a button that copies the address.
  function linkItem(label, href) {
    const box = el('span', 'delve-link');
    const a = el('a', null);
    a.href = href; a.target = '_blank'; a.rel = 'noopener noreferrer';
    a.append(document.createTextNode(label), icon('external'));
    const btn = el('button', 'delve-copy');
    btn.type = 'button';
    btn.title = 'Copy link'; btn.setAttribute('aria-label', 'Copy ' + label + ' link');
    btn.append(icon('copy'));
    btn.addEventListener('click', e => {
      e.preventDefault(); e.stopPropagation();
      copyText(href).then(() => {
        btn.textContent = ''; btn.append(icon('check'));
        setTimeout(() => { btn.textContent = ''; btn.append(icon('copy')); }, 1200);
      }).catch(() => {});
    });
    box.append(a, btn);
    return box;
  }

  // IMDb / Internet Archive links, or null when the program has neither.
  // `block`: a site block that may already show a link (the watch page has its own "via archive.org" tag); that link is skipped.
  function makeLinks(detail, item, cls, block) {
    const links = el('div', (cls || 'guide-info-now-desc') + ' delve-prog-links');
    const siteHas = sel => !!block && !!block.querySelector(sel + ':not(.delve-link a)');
    if (detail && detail.imdbId && /^tt\d+$/.test(detail.imdbId) && !siteHas('a[href*="imdb.com/title"]')) {
      links.append(linkItem('IMDb', 'https://www.imdb.com/title/' + detail.imdbId + '/'));
    }
    if (item && item.id && !siteHas('a[href*="archive.org/details"]')) {
      links.append(linkItem('Internet Archive', 'https://archive.org/details/' + encodeURIComponent(item.id)));
    }
    return links.childNodes.length ? links : null;
  }

  // The same links in the site's "now playing" block (the tuned channel's current program).
  const nowCache = new Map();   // channel|title -> { detail, item }
  let nowPending = '';
  const NOW_RETRY_MS = 30 * 1000;
  const nowFailedAt = new Map();   // channel|title -> when its lookup failed
  const clockSecs = s => {
    const p = String(s || '').replace(/[^\d:]/g, '').split(':').map(Number);
    return !p.length || p.some(isNaN) ? 0 : p.reduce((a, v) => a * 60 + v, 0);
  };
  function putNowLinks(block, key, cls) {
    const old = block.querySelector('.delve-now-links');
    if (old && old.dataset.key === key) return;
    if (old) old.remove();
    const hit = nowCache.get(key);
    const links = hit && makeLinks(hit.detail, hit.item, cls, block);
    if (!links) return;
    links.classList.add('delve-now-links');
    links.dataset.key = key;
    const anchor = block.querySelector('.vcr-progress');
    block.insertBefore(links, anchor || null);
  }
  // Where the site shows the playing program: the guide's info column, and the info under the player in watch and channel
  // mode. Each has its own title element and text class; the channel comes from the guide's highlighted row, or from the
  // address in watch/channel mode.
  const NOW_BLOCKS = [
    { block: '.app--guide .stage-info-col > .guide-info-now', title: '.guide-info-now-title', cls: 'guide-info-now-desc' },
    { block: '.app--watch .stage-player-info > .player-info-current', title: '.player-info-title', cls: 'player-info-desc' },
  ];
  function ensureNowLinks() {
    if (!settings.programInfo) document.querySelectorAll('.delve-now-links').forEach(n => n.remove());
    if (!settings.programInfo && !settings.tapesOn) return;   // Check out tape reads the same lookup
    NOW_BLOCKS.forEach(t => {
      const block = document.querySelector(t.block);
      if (!block) return;
      const chId = block.closest('.app--guide') ? highlightedChannel() : decodeURIComponent(location.pathname.split('/')[1] || '');
      const titleEl = block.querySelector(t.title);
      const title = titleEl && titleEl.textContent.trim();
      if (!chId || !title) return;
      const key = chId + '|' + title;
      if (nowCache.has(key)) return settings.programInfo ? putNowLinks(block, key, t.cls) : undefined;
      if (nowPending === key || Date.now() - nowFailedAt.get(key) < NOW_RETRY_MS) return;
      nowPending = key;
      const el1 = block.querySelector('.vcr-elapsed'), el2 = block.querySelector('.vcr-remaining');
      const durSec = clockSecs(el1 && el1.textContent) + clockSecs(el2 && el2.textContent);
      findProgram(chId, title, durSec).then(found => {
        keepProgram(nowCache, key, { detail: found.detail, item: found.item });
      }).catch(() => { keepProgram(nowFailedAt, key, Date.now()); }).then(() => { nowPending = ''; ensureNowLinks(); if (settings.tapesOn) ensureTapes(); });
    });
  }

  // The site opens its program card for programs that have not started and tunes the channel for the others. To open the
  // card for a program that has started, its cell is shown to the site as a future one for the length of one re-sent click.
  let resendingClick = false;
  function openSiteCardForStarted(cell, e) {
    const start = cell.getAttribute('data-start'), wasCurrent = cell.classList.contains('current');
    cell.setAttribute('data-start', String(Date.now() + 365 * 86400000));
    cell.classList.remove('current');
    // A site version without cards here does not cancel the click, so it tunes as before.
    resendingClick = true;
    try { cell.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, button: 0, clientX: e.clientX, clientY: e.clientY })); }
    finally { resendingClick = false; }
    if (start === null) cell.removeAttribute('data-start'); else cell.setAttribute('data-start', start);
    if (wasCurrent) cell.classList.add('current');
  }

  const programHasStarted = cell => cell.classList.contains('current')
    || (cell.hasAttribute('data-start') && Number(cell.dataset.start) <= Date.now());

  // Capture phase, before the site: a hidden channel's dimmed row can't be tuned, and a program that has started opens the card.
  document.addEventListener('click', e => {
    if (resendingClick) return;
    const t = e.target;
    if (!t || !t.closest || t.closest('.delve-star, .delve-hidebtn, .delve-programs-btn')) return;
    if (t.closest('.grid-row[data-delve-dim]')) { e.stopPropagation(); e.preventDefault(); return; }
    const programCell = settings.programInfo && !t.closest('.delve-marathon-program') && t.closest(':is(.app--guide, .app--watch:not(.app--channel)) .tv-grid-body .grid-program');
    if (programCell && programHasStarted(programCell)) { e.stopPropagation(); e.preventDefault(); openSiteCardForStarted(programCell, e); }
  }, true);

  // Program information adds IMDb / Archive links to the site's program card, under its description; Tape stack adds a Check out
  // tape button to its buttons while the program is playing. The card is found by its channel, title and start time.
  const cardCache = new Map();   // channel|title|start -> { detail, item }
  let cardPending = '';
  function ensureCardLinks() {
    const card = (settings.programInfo || settings.tapesOn) && document.querySelector(':is(.app--guide, .app--watch:not(.app--channel)) .guide-card .scard');
    const oldLinks = document.querySelector('.delve-card-links'), oldTape = document.querySelector('.delve-card-tape');
    if (oldLinks && (!card || !settings.programInfo)) oldLinks.remove();
    if (oldTape && (!card || !settings.tapesOn)) oldTape.remove();
    if (!card) return;
    const titleEl = card.querySelector('.scard-title'), left = card.querySelector('.scard-left'), acts = card.querySelector('.scard-acts');
    const title = titleEl && titleEl.textContent.trim();
    if (!title || !left) { warnMissing('.scard-title', 'Program information links on the program card'); return; }
    const key = [card.dataset.channel, title, card.dataset.start].join('|');
    const hit = cardCache.get(key);
    if (!hit) {
      if (cardPending === key) return;
      cardPending = key;
      const lengthText = Array.from(card.querySelectorAll('.scard-meta > span'), x => x.textContent).find(x => /(HR|MIN)/.test(x)) || '';
      const hours = /(\d+)\s*HR/.exec(lengthText), minutes = /(\d+)\s*MIN/.exec(lengthText);
      const durSec = (hours ? +hours[1] : 0) * 3600 + (minutes ? +minutes[1] : 0) * 60;
      findProgram(card.dataset.channel, title, durSec).then(found => { keepProgram(cardCache, key, { detail: found.detail, item: found.item }); })
        .catch(() => { keepProgram(cardCache, key, { detail: null, item: null }); })
        .then(() => { cardPending = ''; ensureCardLinks(); });
      return;
    }
    if (settings.programInfo && !(oldLinks && oldLinks.dataset.key === key && left.contains(oldLinks))) {
      if (oldLinks) oldLinks.remove();
      const links = makeLinks(hit.detail, hit.item, 'delve-card-links');
      if (links) {
        links.dataset.key = key;
        const desc = left.querySelector('.scard-desc');
        if (desc) desc.after(links); else left.append(links);
      }
    }
    if (settings.tapesOn) {
      const start = Number(card.dataset.start), item = hit.item;
      const playing = !!item && Date.now() >= start && Date.now() < start + item.duration * 1000;
      if (oldTape && (!playing || oldTape.dataset.key !== key || !acts || !acts.contains(oldTape))) oldTape.remove();
      if (playing && acts && !acts.querySelector('.delve-card-tape')) {
        const button = makeTapeButton(hit);
        if (button) { button.classList.add('delve-card-tape'); button.dataset.key = key; acts.insertBefore(button, acts.querySelector('.scard-close')); }
      }
    }
  }
