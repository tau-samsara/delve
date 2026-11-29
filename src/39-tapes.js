  // ---------------------------------------------------------------------------
  // Tape stack. A tape is a program saved from its info card: the playlist item the site plays from, as the site lists it. The stack is a mode of the guide panel (a TAPES tab beside GUIDE) and plays as a TAPES channel: the page's fetch is wrapped
  // so the site's lineup holds one more channel, which the site loads, tunes and plays like any other. Stored apart from the
  // settings, so "Reset all settings" keeps the tapes.
  // ---------------------------------------------------------------------------
  const TAPES_KEY = 'tapes';
  const TAPES_CHANNEL_ID = 'delve-tapes';
  const TAPES_START_KEY = 'delve-tapes-start';   // sessionStorage: the tape the next page load starts the channel on
  const TAPES_MODE_KEY = 'delve-tapes-mode';     // sessionStorage: '1' while the TAPES tab is the one showing
  const TAPES_VIEW_KEY = 'delve-tapes-view';     // sessionStorage: 'stack' or 'saved', the view of the TAPES tab
  const STACK_KEY = 'tape-stack';
  const MAX_TAPES = 5;
  const TAPE_LOAN_MS = 48 * 60 * 60 * 1000;   // a checked-out tape is returned this long after checkout

  const TAPES_CSS = `
.delve-modebar { position: sticky; top: 0; left: 0; z-index: 9; flex: 0 0 auto; box-sizing: border-box; height: 52px; padding: 8px; display: flex; gap: var(--space-2, 8px); background: inherit; }
.delve-modebar .view-switch-key { flex: 1 1 0; text-transform: uppercase; letter-spacing: 1px; font-weight: 700; cursor: pointer; }
/* The tab bar takes the top 52px; the toolbar and the time header sit below it. */
html[data-delve-modes] :is(.app--guide, .app--watch:not(.app--channel)) .tv-grid .delve-bar { top: 52px; }
html[data-delve-modes] :is(.app--guide, .app--watch:not(.app--channel)) .tv-grid .grid-time-header { top: 52px; }
html[data-delve-modes][data-delve-bar] :is(.app--guide, .app--watch:not(.app--channel)) .tv-grid .grid-time-header { top: 104px; }
html[data-delve-tapes-mode] :is(.app--guide, .app--watch:not(.app--channel)) .tv-grid > :not(.delve-modebar):not(.delve-tapes-view) { display: none !important; }
.delve-tapes-view { position: sticky; left: 0; flex: 1 1 auto; box-sizing: border-box; padding: 0 8px 8px; }
.delve-tapes-empty { margin: 0; padding: 8px; }
.delve-tape-views { display: flex; gap: var(--space-2, 8px); padding: 0 0 8px; }
.delve-tape-views .view-switch-key { flex: 0 0 160px; text-transform: uppercase; letter-spacing: 1px; font-weight: 700; cursor: pointer; }
.delve-tape-head, .delve-tape-row { display: grid; align-items: center; gap: var(--space-2, 8px); padding: 6px 8px; }
.delve-saved-row { grid-template-columns: 72px minmax(0, 1fr) 84px 80px; }
.delve-stack-row { grid-template-columns: 28px 72px minmax(0, 1fr) 84px 72px 88px; }
@media (max-width: 640px) {
  .delve-stack-row { grid-template-columns: 20px 56px minmax(0, 1fr) 56px 72px; }
  .delve-stack-row > .delve-tape-length { display: none; }
  .delve-saved-row { grid-template-columns: 76px minmax(0, 1fr) 72px; }
  .delve-saved-row > .delve-tape-length { display: none; }
  .delve-tape-views .view-switch-key { flex: 1 1 0; }
  .delve-tape-head { display: none; }
}
.delve-tape-grip { cursor: grab; text-align: center; opacity: .7; }
.delve-drop-before { box-shadow: 0 -2px 0 var(--gold, #ffd740); }
.delve-drop-after { box-shadow: 0 2px 0 var(--gold, #ffd740); }
.delve-tape-action:disabled { opacity: .5; cursor: default; }
.delve-tape-head { color: var(--cyan, #00ccdd); font-size: 12px; letter-spacing: 1px; text-transform: uppercase; border-bottom: 1px solid var(--border-color, rgb(38, 82, 178)); }
.delve-tape-row { border-bottom: 1px solid var(--border-color, rgb(38, 82, 178)); }
.delve-tape-row { cursor: pointer; }
.delve-tape-title { display: flex; align-items: baseline; gap: var(--space-2, 8px); min-width: 0; }
.delve-tape-name { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.delve-tape-play, .delve-tape-remove, .delve-tape-action { min-height: 30px; padding: 0 8px; text-transform: uppercase; letter-spacing: 1px; font-weight: 700; cursor: pointer; }
.delve-tape-play:disabled { opacity: .4; cursor: default; }
html[data-delve-tapes-empty] .grid-row[data-channel="delve-tapes"] { display: none !important; }
html[data-delve-tapes-channel] :is(.comment-btn-wrap, .comment-input-popover, .react-wrap, .reaction-bar-inline) { display: none !important; }
.guide-actions .delve-tape-save { margin-left: auto; }
.guide-info-upcoming-item .delve-tape-save { flex: 0 0 auto; white-space: nowrap; margin-left: auto; align-self: center; min-height: 24px; padding: 0 8px; text-transform: uppercase; letter-spacing: 1px; font-weight: 700; cursor: pointer; }
.delve-tape-save-row .delve-tape-save { min-height: 24px; padding: 0 8px; text-transform: uppercase; letter-spacing: 1px; font-weight: 700; cursor: pointer; }
.delve-prog-labelrow .delve-tape-save { margin-left: auto; min-height: 24px; padding: 0 8px; text-transform: uppercase; letter-spacing: 1px; font-weight: 700; cursor: pointer; }
`;

  // Many programs share one Archive item and differ by file (episodes of a series): the file is part of what a tape is.
  const tapeKey = item => item.id + '|' + (item.file || item.mp4 || '');   // an Archive id never holds a "|"

  function validTape(tape) {
    const item = tape && tape.item;
    return !!item && typeof item === 'object' && typeof item.id === 'string' && item.id !== '' && typeof item.title === 'string' &&
      Number.isInteger(item.duration) && item.duration > 0;
  }
  function loadTapes() {
    try {
      const raw = GM_getValue(TAPES_KEY, null);
      const list = typeof raw === 'string' ? JSON.parse(raw) : raw;
      if (!Array.isArray(list)) return [];
      const seen = new Set();
      const now = Date.now();
      return list.filter(validTape).filter(t => !seen.has(tapeKey(t.item)) && seen.add(tapeKey(t.item))).map(t => ({
        item: t.item,
        detail: t.detail && typeof t.detail === 'object' && !Array.isArray(t.detail) ? t.detail : null,   // null: not looked up yet
        checkedOutAt: Number.isFinite(t.checkedOutAt) && t.checkedOutAt <= now ? t.checkedOutAt : now,   // tapes saved before checkout limits start their loan on first load
      })).filter(t => now - t.checkedOutAt < TAPE_LOAN_MS);
    } catch (e) { return []; }
  }
  let tapes = loadTapes();
  function saveTapes() {
    try { GM_setValue(TAPES_KEY, tapes); }
    catch (e) { console.warn('[delve] could not save tapes', e); }
  }
  // The site's details for a program (description, director, stars, IMDb id, season, episode) live beside its channel's
  // manifest; a tape keeps its own copy so the TAPES channel can show them.
  async function findTapeDetail(item) {
    const key = tapeKey(item);
    const lineup = await getLineup();
    for (const ch of lineup.channels || []) {
      for (const v of orderedVersions(ch)) {
        const { m, d } = await getVersion(v);
        const index = m.items.findIndex(it => tapeKey(it) === key);
        if (index >= 0) return (d.items || [])[index] || {};
      }
    }
    return {};
  }
  async function fillTapeDetails() {
    for (const tape of tapes.filter(t => !t.detail)) {
      try { tape.detail = await findTapeDetail(tape.item); saveTapes(); }
      catch (e) { console.warn('[delve] could not look up the details of a saved tape', e); return; }
    }
  }
  // The stack: the saved tapes the channel plays, in order. Each entry is a tape key and an on/off switch.
  function loadStack() {
    try {
      const raw = GM_getValue(STACK_KEY, null);
      const list = typeof raw === 'string' ? JSON.parse(raw) : raw;
      if (!Array.isArray(list)) return [];
      const seen = new Set();
      return list.filter(e => e && typeof e.key === 'string' && tapes.some(t => tapeKey(t.item) === e.key) && !seen.has(e.key) && seen.add(e.key))
        .map(e => ({ key: e.key, on: e.on !== false }));
    } catch (e) { return []; }
  }
  let stack = loadStack();
  function saveStack() {
    tapesChannelDirty = true;
    try { GM_setValue(STACK_KEY, stack); }
    catch (e) { console.warn('[delve] could not save the tape stack', e); }
  }
  const stackedTape = entry => tapes.find(t => tapeKey(t.item) === entry.key);
  const isStacked = tape => stack.some(e => e.key === tapeKey(tape.item));
  function removeTape(tape) {
    tapes = tapes.filter(t => t !== tape);
    stack = stack.filter(e => e.key !== tapeKey(tape.item));
    saveTapes();
    saveStack();
  }
  const isSaved = item => tapes.some(t => tapeKey(t.item) === tapeKey(item));
  const shelfFull = () => tapes.length >= MAX_TAPES;
  function toggleTape(item) {
    if (isSaved(item)) removeTape(tapes.find(t => tapeKey(t.item) === tapeKey(item)));
    else if (shelfFull()) return;
    else { tapes.push({ item: JSON.parse(JSON.stringify(item)), detail: null, checkedOutAt: Date.now() }); saveTapes(); fillTapeDetails(); }
    renderTapes();
  }
  function returnDueTapes() {
    const now = Date.now();
    const due = tapes.filter(t => now - t.checkedOutAt >= TAPE_LOAN_MS);
    if (!due.length) return;
    tapes = tapes.filter(t => !due.includes(t));
    stack = stack.filter(e => tapes.some(t => tapeKey(t.item) === e.key));
    saveTapes();
    saveStack();
    renderTapes();
  }
  setInterval(returnDueTapes, 60000);

  // Runs in the page (see installTapesHelper); self-contained because it is serialized to text. The channel is added to every
  // lineup the site loads, and its manifest and details are answered from the saved items. Everything else is untouched.
  // The site re-reads its lineup every few minutes and when the tab becomes visible; an update from Delve (new items) makes it
  // do so at once. A channel the site already has can't be removed by a lineup, so with no items it is sent as "coming soon".
  function tapesPageHelper(channelId, initial) {
    const realFetch = window.fetch.bind(window);
    const json = body => new Response(JSON.stringify(body), { status: 200, headers: { 'Content-Type': 'application/json' } });
    let state = initial;
    let version = 0;
    let current = null;   // the newest built version: { version, epochMs, startIndex, items, manifest, details }
    const built = {};     // by version: the site asks for each version's files by address
    let templateManifest = null;
    let building = null;   // lineups are read several at once; they share one build
    async function build(lineup, url) {
      if (!templateManifest) {
        const template = lineup.channels.find(c => c && !c.comingSoon && c.versions && c.versions.length);
        if (!template) return;
        templateManifest = await realFetch(url.replace(/lineup\.json.*$/, '') + template.versions[0].manifest).then(r => r.json());
      }
      version = Math.max(Math.floor(Date.now() / 1000), version + 1);   // later versions win on the site
      const epochMs = Date.now();
      current = built[version] = {
        version, epochMs, startIndex: state.startIndex, items: state.items,
        manifest: { engine: templateManifest.engine, channel: channelId, version, items: state.items, bumps: [], audio: [], platform: templateManifest.platform, ads: null, build: templateManifest.build },
        details: { channel: channelId, version, items: state.details, build: templateManifest.build },
      };
    }
    async function addChannel(response, url) {
      const lineup = await response.clone().json();
      if (state.items.length && !current) await (building = building || build(lineup, url).finally(() => { building = null; }));
      if (!current) return response;
      const empty = !state.items.length;
      const logomark = { type: 'pixel', rows: [   // 32x32 like the site's channels: l light gold ring, o orange, r red, p white, k black
        '.....llllllllllllllllllllll.....',
        '...llllllllllllllllllllllllll...',
        '..lllloooooooooooooooooooollll..',
        '.llloooooooooooooooooooooooolll.',
        '.llooooooooooooooooooooooooooll.',
        'llloooooooooooooooooooooooooolll',
        'llooooooooooooooooooooooooooooll',
        'llooooooooooooooooooooooooooooll',
        'llokkkkkkkkkkkkkkkkkkkkkkkkkkoll',
        'llokkkkkkkkkkkkkkkkkkkkkkkkkkoll',
        'llooooooooooooooooooooooooooooll',
        'llokkkkkkkkkkkkkkkkkkkkkkkkkkoll',
        'llokkkkkkkkkkkkkkkkkkkkkkkkkkoll',
        'llokkkppppkrrrrrrrrrrkppppkkkoll',
        'llokkpppkkkppppppppppkpppppkkoll',
        'llokkppkkkkppkkkkkkppkkkpppkkoll',
        'llokppkkkkkppppppppppkkkkpppkoll',
        'llokppkkkpkppkkkkkkppkpkkpppkoll',
        'llokppkkkkkppppppppppkkkkpppkoll',
        'llokkppkkkkppkkkkkkppkkkpppkkoll',
        'llokkpppkkkppppppppppkpppppkkoll',
        'llokkkppppkppppppppppkppppkkkoll',
        'llokkkkkkkkkkkkkkkkkkkkkkkkkkoll',
        'llookkkkkkkkkkkkkkkkkkkkkkkkooll',
        'llooooooooooooooooooooooooooooll',
        'llooooooooooooooooooooooooooooll',
        'llloooooooooooooooooooooooooolll',
        '.llooooooooooooooooooooooooooll.',
        '.llloooooooooooooooooooooooolll.',
        '..lllloooooooooooooooooooollll..',
        '...llllllllllllllllllllllllll...',
        '.....llllllllllllllllllllll.....',
      ] };
      lineup.channels.push({
        id: channelId, name: 'TAPES', emoji: '📼', color: '#ffd740', description: 'Your checked-out tapes, one after another.', family: null, logomark, dial: -1,
        comingSoon: empty || undefined,
        stats: { items: current.items.length, videoSeconds: current.items.reduce((sum, item) => sum + item.duration, 0) },
        versions: [{ v: current.version, manifest: 'manifests/' + channelId + '/v' + current.version + '.json', details: 'details/' + channelId + '/v' + current.version + '.json', epochMs: current.epochMs, effectiveAtMs: current.epochMs, startIndex: current.startIndex }],
      });
      return json(lineup);
    }
    window.fetch = function (input, init) {
      const url = typeof input === 'string' ? input : (input && input.url) || String(input);
      if (/\/lineup\.json(\?|$)/.test(url)) {
        return realFetch(input, init).then(response => (response.ok ? addChannel(response, url).catch(() => response) : response));
      }
      const files = /\/(manifests|details)\/([^/]+)\/v(\d+)\.json/.exec(url);
      if (files && files[2] === channelId && built[files[3]]) return Promise.resolve(json(files[1] === 'manifests' ? built[files[3]].manifest : built[files[3]].details));
      return realFetch(input, init);
    };
    window.addEventListener('delve-tapes-update', event => {
      try { state = JSON.parse(event.detail); } catch (e) { return; }
      if (state.items.length) current = null;   // rebuilt as a new version on the next lineup
      document.dispatchEvent(new Event('visibilitychange'));   // the site re-reads its lineup when the tab becomes visible
    });
  }
  let tapesHelperInstalled = false, tapesChannelDirty = false, tapesChannelWasOn = settings.tapesOn;
  function tapesChannelState(startIndex) {
    const playableTapes = stack.filter(e => e.on).map(stackedTape);
    return { items: playableTapes.map(t => t.item), details: playableTapes.map(t => t.detail || {}), startIndex };
  }
  function installTapesHelper(state) {
    try {
      const s = document.createElement('script');
      s.textContent = '(' + tapesPageHelper.toString() + ')(' + JSON.stringify(TAPES_CHANNEL_ID) + ',' + JSON.stringify(state) + ');';
      (document.head || root).appendChild(s);
      s.remove();
      tapesHelperInstalled = true;
    } catch (e) { console.warn('[delve] could not add the TAPES channel; playing the stack is unavailable'); }
  }
  function addTapesChannel() {
    const state = tapesChannelState(0);
    let startId = '';
    try { startId = sessionStorage.getItem(TAPES_START_KEY) || ''; sessionStorage.removeItem(TAPES_START_KEY); } catch (e) { /* start at the first tape */ }
    state.startIndex = Math.max(0, state.items.findIndex(item => tapeKey(item) === startId));
    root.toggleAttribute('data-delve-tapes-empty', !state.items.length);
    installTapesHelper(state);
  }
  // Stack or feature changes reach the page's channel at once; the site shows or drops the channel on its next lineup read.
  function syncTapesChannel() {
    tapesChannelDirty = false;
    tapesChannelWasOn = settings.tapesOn;
    const state = settings.tapesOn ? tapesChannelState(0) : { items: [], details: [], startIndex: 0 };
    root.toggleAttribute('data-delve-tapes-empty', !state.items.length);
    if (tapesHelperInstalled) { window.dispatchEvent(new CustomEvent('delve-tapes-update', { detail: JSON.stringify(state) })); return; }
    if (!state.items.length) return;
    installTapesHelper(state);
    document.dispatchEvent(new Event('visibilitychange'));
  }
  if (settings.tapesOn) { addTapesChannel(); fillTapeDetails(); }

  // The check-out button on a program's info card.
  const tapeButtons = new Set();
  function makeTapeButton(item, inActionRow) {
    if (!settings.tapesOn || !item || typeof item.id !== 'string' || !item.id || !Number.isInteger(item.duration) || item.duration <= 0) return null;
    const btn = el('button', 'bbtn bbtn-outline delve-tape-save' + (inActionRow ? ' guide-channel-btn' : ''));   // the row's styling hangs on the site's class
    btn.type = 'button';
    const paint = () => {
      const saved = isSaved(item);
      btn.textContent = saved ? 'Checked out' : 'Check out tape';
      btn.setAttribute('aria-pressed', String(saved));
      btn.disabled = !saved && shelfFull();
      btn.title = btn.disabled ? 'You can have ' + MAX_TAPES + ' tapes checked out. Return one, or wait for one to be returned after 48 hours.' : '';
    };
    tapeButtons.add(btn);
    btn.addEventListener('click', () => { toggleTape(item); paint(); });
    btn.repaint = paint;
    paint();
    return btn;
  }
  // In the guide the button lives in the site's action row (WATCH, VIEW CHANNEL): for the card now shown, otherwise for the
  // program the site's "Now playing" block shows (found by the same lookup that adds its IMDb / Archive links).
  let tapeCardItem = null, tapeSaveButton = null;
  function removeSaveButton() {
    if (tapeSaveButton && tapeSaveButton.parentNode && tapeSaveButton.parentNode.matches('.delve-tape-save-row')) tapeSaveButton.parentNode.remove();
    if (tapeSaveButton) tapeSaveButton.remove();
    tapeSaveButton = null;
  }
  function nowPlayingItem(blockIndex) {
    const { block, title } = NOW_BLOCKS[blockIndex];
    const titleElement = document.querySelector(block + ' ' + title);
    const channelId = blockIndex === 0 ? highlightedChannel() : decodeURIComponent(location.pathname.split('/')[1] || '');
    const found = titleElement && channelId && nowCache.get(channelId + '|' + titleElement.textContent.trim());
    return (found && found.item) || null;
  }
  // Where the button goes: the guide's action row, or, in watch mode with no card open, the player info under the player.
  function ensureSaveButton() {
    const actions = document.querySelector('.app--guide .stage-info-col > .guide-actions');
    const playerInfo = actions || tapeCardItem ? null : document.querySelector(NOW_BLOCKS[1].block);
    const host = actions || playerInfo;
    const item = host && (actions ? tapeCardItem || nowPlayingItem(0) : nowPlayingItem(1));
    if (!host || !item) { removeSaveButton(); return; }
    const buttonKey = tapeKey(item) + (actions ? '|row' : '|info');
    if (!tapeSaveButton || tapeSaveButton.dataset.itemId !== buttonKey) {
      removeSaveButton();
      tapeSaveButton = makeTapeButton(item, !!actions);
      if (tapeSaveButton) tapeSaveButton.dataset.itemId = buttonKey;
    }
    if (!tapeSaveButton) return;
    if (actions) { if (tapeSaveButton.parentNode !== actions) actions.append(tapeSaveButton); return; }
    if (!tapeSaveButton.parentNode || !tapeSaveButton.parentNode.matches('.delve-tape-save-row') || tapeSaveButton.parentNode.parentNode !== playerInfo) {
      const row = el('div', 'guide-info-now-desc delve-tape-save-row');
      row.append(tapeSaveButton);
      playerInfo.insertBefore(row, playerInfo.querySelector('.vcr-progress'));
    }
  }

  // The guide panel gets two tabs, GUIDE and TAPES. TAPES hides the guide and shows the tape stack as a table in its place.
  const readTapesMode = () => { try { return sessionStorage.getItem(TAPES_MODE_KEY) === '1'; } catch (e) { return false; } };   // kept across the reload Play causes
  function setTapesMode(on) {
    tapesMode = on;
    try { sessionStorage.setItem(TAPES_MODE_KEY, on ? '1' : '0'); } catch (e) { /* the mode is not kept */ }
  }
  let modeTabs = null, tapeTable = null, tapesMode = readTapesMode();
  const guidePanel = () => document.querySelector(':is(.app--guide, .app--watch:not(.app--channel)) .tv-grid');
  function paintTabs() {
    if (!modeTabs) return;
    modeTabs.querySelectorAll('button').forEach(b => {
      const on = (b.dataset.view === 'tapes') === tapesMode;
      b.classList.toggle('view-switch-key--on', on);
      b.setAttribute('aria-selected', String(on));
    });
    modeTabs.querySelector('[data-view="tapes"]').textContent = 'Tapes (' + tapes.length + ')';
  }
  // Reload with the TAPES channel tuned: the guide opens on the channel in localStorage "spelunkr-last-channel". In watch the
  // page is reloaded on the channel's own address; the site opens a channel address in watch when history.state has a returnTo.
  function playFrom(entry) {
    try {
      sessionStorage.setItem(TAPES_START_KEY, entry.key);
      localStorage.setItem('spelunkr-last-channel', TAPES_CHANNEL_ID);
    } catch (e) { console.warn('[delve] could not tune the TAPES channel; Play from here is unavailable'); return; }
    if (document.querySelector('.app--watch:not(.app--channel)')) history.replaceState({ ...history.state, returnTo: TAPES_CHANNEL_ID, watch: true }, '', '/' + TAPES_CHANNEL_ID);
    location.reload();
  }
  const readTapesView = () => { try { return sessionStorage.getItem(TAPES_VIEW_KEY) === 'stack' ? 'stack' : 'saved'; } catch (e) { return 'saved'; } };
  let tapesView = readTapesView();
  function setTapesView(view) {
    tapesView = view;
    try { sessionStorage.setItem(TAPES_VIEW_KEY, view); } catch (e) { /* the view is not kept */ }
    renderTapes();
  }
  const tapeTitleCell = tape => {
    const title = el('div', 'delve-tape-title');
    title.append(el('span', 'delve-tape-name', tape.item.title));
    if (tape.item.year) title.append(el('span', 'btag btag-ghost', tape.item.year));
    return title;
  };
  function savedRow(tape) {
    const row = el('div', 'delve-tape-row delve-saved-row');
    const add = el('button', 'bbtn bbtn-outline delve-tape-action', isStacked(tape) ? 'In stack' : 'Add');
    add.type = 'button';
    add.disabled = isStacked(tape);
    add.setAttribute('aria-label', 'Add ' + tape.item.title + ' to the stack');
    add.addEventListener('click', () => { stack.push({ key: tapeKey(tape.item), on: true }); saveStack(); renderTapes(); });
    const remove = el('button', 'bbtn bbtn-outline delve-tape-remove', 'Return');
    remove.type = 'button';
    remove.title = 'Return this tape';
    remove.setAttribute('aria-label', 'Return ' + tape.item.title);
    remove.addEventListener('click', () => { removeTape(tape); renderTapes(); });
    row.addEventListener('click', e => { if (!e.target.closest('button')) openTapeCard(tape); });
    row.append(add, tapeTitleCell(tape), el('div', 'delve-tape-length', fmtDur(tape.item.duration)), remove);
    return row;
  }
  let draggedEntry = null;
  function stackRow(entry) {
    const tape = stackedTape(entry);
    const row = el('div', 'delve-tape-row delve-stack-row');
    row.draggable = true;
    row.addEventListener('dragstart', e => { draggedEntry = entry; e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', entry.key); });
    row.addEventListener('dragend', () => { draggedEntry = null; row.classList.remove('delve-drop-before', 'delve-drop-after'); });
    row.addEventListener('dragover', e => {
      if (!draggedEntry || draggedEntry === entry) return;
      e.preventDefault();
      const after = e.clientY > row.getBoundingClientRect().top + row.offsetHeight / 2;
      row.classList.toggle('delve-drop-after', after);
      row.classList.toggle('delve-drop-before', !after);
    });
    row.addEventListener('dragleave', () => row.classList.remove('delve-drop-before', 'delve-drop-after'));
    row.addEventListener('drop', e => {
      if (!draggedEntry || draggedEntry === entry) return;
      e.preventDefault();
      const after = row.classList.contains('delve-drop-after');
      stack = stack.filter(x => x !== draggedEntry);
      stack.splice(stack.indexOf(entry) + (after ? 1 : 0), 0, draggedEntry);
      draggedEntry = null;
      saveStack();
      renderTapes();
    });
    const grip = el('div', 'delve-tape-grip', '☰');
    grip.title = 'Drag to reorder';
    const play = el('button', 'bbtn bbtn-gold delve-tape-play', 'Play');
    play.type = 'button';
    play.disabled = !entry.on;
    play.setAttribute('aria-label', 'Play from ' + tape.item.title);
    play.addEventListener('click', () => playFrom(entry));
    const onOff = el('button', 'bbtn bbtn-outline delve-tape-action', entry.on ? 'On' : 'Off');
    onOff.type = 'button';
    onOff.setAttribute('aria-pressed', String(entry.on));
    onOff.setAttribute('aria-label', 'Play ' + tape.item.title + ' on the channel');
    onOff.addEventListener('click', () => { entry.on = !entry.on; saveStack(); renderTapes(); });
    const out = el('button', 'bbtn bbtn-outline delve-tape-remove', 'Remove');
    out.type = 'button';
    out.title = 'Remove from the stack';
    out.setAttribute('aria-label', 'Remove ' + tape.item.title + ' from the stack');
    out.addEventListener('click', () => { stack = stack.filter(x => x !== entry); saveStack(); renderTapes(); });
    row.addEventListener('click', e => { if (!e.target.closest('button, .delve-tape-grip')) openTapeCard(tape); });
    row.append(grip, play, tapeTitleCell(tape), el('div', 'delve-tape-length', fmtDur(tape.item.duration)), onOff, out);
    return row;
  }
  function renderTapes() {
    paintTabs();
    tapeButtons.forEach(b => { if (b.isConnected) b.repaint(); else tapeButtons.delete(b); });
    if (!tapeTable) return;
    tapeTable.textContent = '';
    const views = el('div', 'delve-tape-views view-switch');
    [['saved', 'Checked out (' + tapes.length + '/' + MAX_TAPES + ')'], ['stack', 'Stack (' + stack.length + ')']].forEach(([view, name]) => {
      const b = el('button', 'view-switch-key bbtn bbtn-outline', name);
      b.type = 'button';
      b.classList.toggle('view-switch-key--on', view === tapesView);
      b.addEventListener('click', () => setTapesView(view));
      views.append(b);
    });
    tapeTable.append(views);
    const saved = tapesView === 'saved';
    if (!(saved ? tapes : stack).length) {
      tapeTable.append(el('p', 'delve-tapes-empty', saved ? 'No tapes checked out. Open a program in the guide and press Check out tape.' : 'The stack is empty. Add checked-out tapes to it from the Checked out view.'));
      return;
    }
    const head = el('div', 'delve-tape-head ' + (saved ? 'delve-saved-row' : 'delve-stack-row'));
    (saved ? ['', 'Tape', 'Length', ''] : ['', '', 'Tape', 'Length', 'On', '']).forEach(name => head.append(el('div', null, name)));
    tapeTable.append(head);
    if (saved) tapes.forEach(tape => tapeTable.append(savedRow(tape)));
    else stack.forEach(entry => tapeTable.append(stackRow(entry)));
  }
  // In watch mode the panel is as tall as the whole guide (in the guide view its height is fixed); the tape table is shorter, so the panel is held at the guide's height.
  let heldGuide = null;
  function holdGuideHeight(grid, hold) {
    if (!hold) { grid.style.minHeight = ''; heldGuide = null; return; }
    if (heldGuide === grid) return;
    grid.style.minHeight = '';
    const inTapesMode = root.hasAttribute('data-delve-tapes-mode');
    root.removeAttribute('data-delve-tapes-mode');
    if (tapeTable) tapeTable.style.display = 'none';
    const guideHeight = grid.offsetHeight;
    if (tapeTable) tapeTable.style.display = '';
    if (inTapesMode) root.setAttribute('data-delve-tapes-mode', '1');
    grid.style.minHeight = guideHeight + 'px';
    heldGuide = grid;
  }
  window.addEventListener('resize', () => { heldGuide = null; });
  function removeTapesUi() {
    if (modeTabs) modeTabs.remove();
    if (tapeTable) tapeTable.remove();
    const panel = guidePanel();
    if (panel) holdGuideHeight(panel, false);
    root.removeAttribute('data-delve-modes');
    root.removeAttribute('data-delve-tapes-mode');
  }
  function ensureTapes() {
    if (tapesChannelDirty || settings.tapesOn !== tapesChannelWasOn) syncTapesChannel();
    const onTapesChannel = settings.tapesOn && decodeURIComponent(location.pathname.split('/')[1] || '') === TAPES_CHANNEL_ID;
    if (root.hasAttribute('data-delve-tapes-channel') !== onTapesChannel) root.toggleAttribute('data-delve-tapes-channel', onTapesChannel);
    const grid = settings.tapesOn ? guidePanel() : null;
    if (settings.tapesOn) ensureSaveButton(); else removeSaveButton();
    if (!grid) { removeTapesUi(); return; }
    if (!modeTabs) {
      modeTabs = el('div', 'delve-modebar cv-tabs view-switch');
      modeTabs.setAttribute('role', 'tablist');
      [['guide', 'Guide'], ['tapes', 'Tapes']].forEach(([view, name]) => {
        const b = el('button', 'view-switch-key bbtn bbtn-outline', name);
        b.type = 'button';
        b.setAttribute('role', 'tab');
        b.dataset.view = view;
        b.addEventListener('click', () => { setTapesMode(view === 'tapes'); ensureTapes(); });
        modeTabs.append(b);
      });
    }
    if (grid.firstElementChild !== modeTabs) grid.prepend(modeTabs);
    if (!root.hasAttribute('data-delve-modes')) root.setAttribute('data-delve-modes', '1');
    holdGuideHeight(grid, tapesMode && !!grid.closest('.app--watch'));
    if (root.hasAttribute('data-delve-tapes-mode') !== tapesMode) root.toggleAttribute('data-delve-tapes-mode', tapesMode);
    if (!tapesMode) { if (tapeTable) tapeTable.remove(); paintTabs(); return; }
    if (!tapeTable) tapeTable = el('div', 'delve-tapes-view');
    if (tapeTable.parentNode !== grid) { grid.append(tapeTable); renderTapes(); }
    paintTabs();
  }
