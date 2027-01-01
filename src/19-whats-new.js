  // ---------------------------------------------------------------------------
  // What's new. Every change in Delve inside the Delve menu's window: it opens on the installed version's notes, List by
  // picks what the list on the left holds, and the search finds changes by their words, tags and features' other names.
  // changelog-index.json is fetched from GitHub until one fetch succeeds.
  // ---------------------------------------------------------------------------
  const CHANGELOG_CSS = `
/* The program list's window. */
.delve-changelog-scrim { position: fixed; inset: 0; z-index: 2147483002; display: flex; align-items: flex-start; justify-content: center; padding: 6vh var(--space-4, 16px) 0; box-sizing: border-box; background: rgba(0, 0, 0, .6); }
.delve-changelog-scrim[hidden] { display: none; }
.delve-changelog { display: flex; flex-direction: column; width: min(640px, 100%); height: min(84vh, 680px); box-sizing: border-box; padding: var(--space-4, 16px); background: var(--bg-deep, #060b1e); color: var(--text, #e8eaf0); border: 1px solid var(--border-color, rgb(38, 82, 178)); font-family: var(--font-mono, "Courier New", monospace); font-size: 14px; line-height: 1.4; }
html.theme-8s .delve-changelog { background: var(--8s-box); border: 0; box-shadow: var(--8s-ring-thin), 0 0 0 1px #141414; }
.delve-changelog-note { opacity: .75; }

/* Only the list on the left scrolls, so Back stays in view. */
.delve-news { grid-template-rows: auto minmax(0, 1fr); }
.delve-news-tools { display: flex; grid-column: 1 / -1; gap: 8px; padding: 10px 8px; background: var(--menu-deep); border-bottom: 1px solid var(--menu-line); }
.delve-news-tools .ssearch-input { flex: 1; min-width: 0; height: 40px; min-height: 40px; padding: 0 12px; border: 0; border-radius: 0; box-shadow: inset 0 0 0 1px var(--menu-line); background: var(--menu-panel); color: var(--text, #e8eaf0); font: inherit; font-size: 17px; line-height: 40px; }   /* a lower line cuts off the site's tall letters */
.delve-news-tools .bbtn { min-width: 84px; }
.delve-news-tools .delve-select { height: 40px; }
.delve-news-list-by { display: flex; align-items: center; gap: 8px; white-space: nowrap; }
.delve-news-side { display: flex; flex-direction: column; min-width: 0; min-height: 0; background: var(--menu-deep); }
.delve-news-side > .delve-menu-nav:first-child { flex: none; border-bottom: 1px solid var(--menu-line); }
.delve-news-back { color: var(--menu-gold); }
.delve-news-groups { flex: 1; min-height: 0; overflow-y: auto; scrollbar-color: var(--menu-line) var(--menu-deep); }
.delve-news-groups > * { flex: none; overflow-wrap: anywhere; }
.delve-news-changes h3 { margin: 0; color: var(--menu-gold); font-size: 24px; font-weight: normal; }
.delve-news-changes h4 { margin: 20px 0 0; color: var(--cyan, #00ccdd); font-size: 17px; font-weight: normal; }
.delve-news-changes p { margin: 0; }
.delve-news-types { flex-wrap: wrap; max-width: 640px; margin: 20px 0 6px; }
.delve-news-change { padding: 14px 0; border-bottom: 1px solid var(--menu-line); }
.delve-news-changes h4 + .delve-news-change { padding-top: 8px; }
.delve-news-changes .delve-news-tags { display: flex; flex-wrap: wrap; gap: 2px 14px; margin-bottom: 5px; }
.delve-news-type { color: var(--cyan, #00ccdd); }
.delve-news-link { padding: 0; border: 0; background: none; color: var(--menu-gold); font: inherit; text-decoration: underline; cursor: pointer; }
.delve-news-text { font-size: 16px; }
.delve-news-text mark { background: none; color: var(--menu-gold); }
.delve-news-changes .delve-news-later { margin-top: 5px; }
@media (max-width: 700px) {
  .delve-news-tools { flex: none; flex-wrap: wrap; }
  .delve-news-tools .ssearch-input { flex: 1 1 55%; }
  .delve-news-list-by { order: 1; width: 100%; }
  .delve-news-list-by .delve-select { flex: 1; }
  .delve-news-types button { flex: 1 1 28%; }
  .delve-news-side { flex: none; flex-direction: row; }
  .delve-news-side > .delve-menu-nav { display: flex; flex-direction: row; }
  .delve-news-side > .delve-menu-nav:first-child { border-right: 1px solid var(--menu-line); border-bottom: 0; }
  .delve-news-groups { min-width: 0; overflow: auto hidden; }
  .delve-news-groups > * { white-space: nowrap; }
}
`;

  function changelogTypes() { return ['Added', 'Changed', 'Deprecated', 'Removed', 'Fixed', 'Security']; }
  function changelogDate(date) {
    const [year, month, day] = date.split('-');
    return new Date(year, month - 1, day).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  }
  // The versions a change belongs to: its first one and those that finished it.
  function changelogReleases(entry) { return [entry, ...(entry.laterVersions || [])]; }

  // The Cable box's Messages page uses this too, and 14-cablebox.js returns before this file runs.
  function fetchChangelog() {
    const CHANGELOG_URL = 'https://raw.githubusercontent.com/tau-samsara/delve/main/changelog-index.json';
    return new Promise((resolve, reject) => GM_xmlhttpRequest({
      method: 'GET', url: CHANGELOG_URL,
      onload: r => {
        try {
          if (r.status >= 300) throw new Error('HTTP ' + r.status);
          const changelog = JSON.parse(r.responseText);
          if (!changelog.entries.length) throw new Error('no entries');
          resolve(changelog);
        } catch (e) { reject(e); }
      },
      onerror: reject,
    }));
  }

  function createWhatsNew(goBack) {
    const LISTS = [
      ['version', 'Version'], ['date', 'Date'], ['areas', 'Area'], ['features', 'Feature'], ['type', 'Type of change'], ['places', 'Screen'], ['settings', 'Setting'],
      ['problems', 'Problem fixed'], ['effects', 'Effect on you'], ['devices', 'Device'], ['looks', 'Skin and palette'], ['keys', 'Key'], ['buttons', 'Button'],
      ['services', 'Outside service'], ['status', 'Status'],
    ];
    const SEARCHED_TAGS = ['type', 'version', 'areas', 'places', 'settings', 'problems', 'effects', 'devices', 'looks', 'keys', 'buttons', 'services'];
    const EVERY_GROUP = '', EVERY_TYPE = 'All', SEARCH_PAUSE_MS = 150;
    let entries = [], entryById = new Map(), listKey = 'version', openGroup = EVERY_GROUP, shownType = EVERY_TYPE;

    const view = el('div', 'delve-menu-body delve-news'), side = el('div', 'delve-news-side'), backRow = el('div', 'delve-menu-nav');
    const groupList = el('nav', 'delve-menu-nav delve-news-groups'), changes = el('div', 'delve-menu-scroll delve-news-changes');
    const back = menuButton('delve-news-back', '‹ Back', goBack);
    groupList.setAttribute('role', 'tablist');
    groupList.setAttribute('aria-label', 'Changes by');
    changes.setAttribute('role', 'tabpanel');
    changes.setAttribute('aria-label', "What's new");
    backRow.append(back);
    side.append(backRow, groupList);

    const tools = el('div', 'delve-news-tools'), searchBox = el('input', 'ssearch-input'), listBy = el('label', 'delve-news-list-by', 'List by');
    const listSelect = el('select', 'delve-select bbtn bbtn-outline');
    const clear = menuButton('delve-news-clear bbtn bbtn-outline', 'Clear', () => {
      searchBox.value = '';
      showFirstGroup();
      searchBox.focus();
    });
    searchBox.type = 'text';
    searchBox.placeholder = 'Search all changes';
    searchBox.setAttribute('aria-label', 'Search all changes');
    LISTS.forEach(([key, name]) => {
      const option = el('option', '', name);
      option.value = key;
      listSelect.append(option);
    });
    listBy.append(listSelect);
    tools.append(searchBox, clear, listBy);
    view.append(tools, side, changes);
    view.hidden = true;

    const compareVersions = (a, b) => a.localeCompare(b, 'en', { numeric: true });
    const groupOrders = {
      version: (a, b) => compareVersions(b, a),
      date: (a, b) => b.localeCompare(a),
      type: (a, b) => changelogTypes().indexOf(a) - changelogTypes().indexOf(b),
    };
    const sortGroups = groups => groups.sort(groupOrders[listKey] || ((a, b) => a.localeCompare(b)));
    const groupsOf = entry => (listKey === 'version' || listKey === 'date'
      ? [...new Set(changelogReleases(entry).map(release => release[listKey]))]
      : [].concat(entry[listKey] || []));
    function groupName(group) {
      if (group === EVERY_GROUP) return 'All changes';
      return listKey === 'date' ? changelogDate(group) : group[0].toUpperCase() + group.slice(1);
    }

    const WORD = /([\p{L}\p{N}]+(?:\.[\p{L}\p{N}]+)*)/u;   // a version number is one word
    const wordsOf = text => text.toLowerCase().split(WORD).filter((part, i) => i % 2);
    const hasWords = (words, searched) => searched.every(word => words.some(other => other.startsWith(word)));
    function prepare(changelog) {
      const otherNames = changelog.otherNames || {};
      entries = changelog.entries.map(entry => {
        const featureWords = wordsOf(entry.features.flatMap(feature => [feature, ...(otherNames[feature] || [])]).join(' '));
        const words = wordsOf([entry.text, ...SEARCHED_TAGS.flatMap(tag => entry[tag] || [])].join(' '));
        return { ...entry, featureWords, words: [...featureWords, ...words] };
      });
      entryById = new Map(entries.map(entry => [entry.id, entry]));
    }
    // The searched feature's own changes come first.
    function foundEntries(searched) {
      const found = entries.filter(entry => hasWords(entry.words, searched));
      const isNamed = entry => hasWords(entry.featureWords, searched);
      return [...found.filter(isNamed), ...found.filter(entry => !isNamed(entry))];
    }

    function openList(key, group) {
      searchBox.value = '';
      listSelect.value = listKey = key;
      openGroup = group;
      shownType = EVERY_TYPE;
      render();
    }
    const link = (key, group, text = group) => menuButton('delve-news-link', text, () => openList(key, group));
    const dateLink = date => link('date', date, changelogDate(date));
    const links = (key, groups) => groups.flatMap((group, i) => (i ? [', ', link(key, group)] : [link(key, group)]));

    function markedText(text, searched) {
      const line = el('p', 'delve-news-text');
      for (const part of text.split(WORD)) {
        const isFound = searched.some(word => part.toLowerCase().startsWith(word));
        line.append(isFound ? el('mark', '', part) : part);
      }
      return line;
    }
    function changeRow(entry, searched, showsVersion) {
      const row = el('div', 'delve-news-change'), tags = el('p', 'delve-news-tags delve-menu-note'), where = el('span');
      if (showsVersion) tags.append(link('version', entry.version), dateLink(entry.date), el('span', 'delve-news-type', entry.type));
      where.append(...links('areas', entry.areas), ' › ', ...links('features', entry.features));
      tags.append(where);
      row.append(tags, markedText(entry.text, searched));
      const laterEntry = entryById.get(entry.changedBy);
      if (laterEntry) {
        const later = el('p', 'delve-news-later delve-menu-note', { removed: 'Removed in ', renamed: 'Renamed in ' }[entry.status] || 'Changed again in ');
        later.append(link('version', laterEntry.version));
        row.append(later);
      }
      return row;
    }

    function groupTab(group, count) {
      const tab = menuButton('delve-news-group', '', () => {
        openGroup = group;
        shownType = EVERY_TYPE;
        render();
      });
      const isInstalled = listKey === 'version' && group === updateCheck.installedVersion;
      tab.setAttribute('role', 'tab');
      tab.setAttribute('aria-selected', String(group === openGroup));
      tab.append(el('span', '', groupName(group)), isInstalled ? el('span', 'delve-menu-new', 'Yours') : el('span', '', String(count)));
      return tab;
    }
    function typeButtons() {
      const usedTypes = changelogTypes().filter(type => entries.some(entry => entry.type === type)), row = el('div', 'delve-seg delve-news-types');
      row.append(...[EVERY_TYPE, ...usedTypes].map(type => {
        const button = menuButton('popup-toggle-btn', type, () => {
          shownType = type;
          render();
        });
        button.classList.toggle('popup-toggle-btn--on', type === shownType);
        button.setAttribute('aria-pressed', String(type === shownType));
        return button;
      }));
      return row;
    }
    function versionNotes(inGroup, searched) {
      const { date } = inGroup.flatMap(changelogReleases).find(release => release.version === openGroup);
      const released = el('p', 'delve-menu-note');
      released.append(dateLink(date));
      return [el('h3', '', 'Version ' + openGroup), released, ...changelogTypes().flatMap(type => {
        const ofType = inGroup.filter(entry => entry.type === type);
        return ofType.length ? [el('h4', '', type), ...ofType.map(entry => changeRow(entry, searched, false))] : [];
      })];
    }
    function groupChanges(inGroup, searched) {
      const shown = inGroup.filter(entry => shownType === EVERY_TYPE || entry.type === shownType);
      const content = [el('h3', '', groupName(openGroup)), el('p', 'delve-menu-note', shown.length === 1 ? '1 change' : shown.length + ' changes')];
      if (listKey !== 'type') content.push(typeButtons());
      if (!inGroup.length) content.push(el('p', '', 'Nothing found. Try fewer words, or the name of a feature.'));
      else if (!shown.length) content.push(el('p', '', 'None of this type. Choose All to see the rest.'));
      return [...content, ...shown.map(entry => changeRow(entry, searched, true))];
    }

    let searchTimer = 0;
    function render() {
      clearTimeout(searchTimer);
      const searched = wordsOf(searchBox.value), found = foundEntries(searched), counts = new Map();
      found.flatMap(groupsOf).forEach(group => counts.set(group, (counts.get(group) || 0) + 1));
      if (!counts.has(openGroup)) openGroup = EVERY_GROUP;
      groupList.replaceChildren(groupTab(EVERY_GROUP, found.length), ...sortGroups([...counts.keys()]).map(group => groupTab(group, counts.get(group))));
      const openTab = groupList.querySelector('[aria-selected="true"]');
      if (openTab.scrollIntoView) openTab.scrollIntoView({ block: 'nearest', inline: 'nearest' });
      clear.hidden = !searchBox.value;
      const inGroup = openGroup === EVERY_GROUP ? found : found.filter(entry => groupsOf(entry).includes(openGroup));
      changes.replaceChildren(...(listKey === 'version' && openGroup !== EVERY_GROUP ? versionNotes : groupChanges)(inGroup, searched));
      changes.scrollTop = 0;
    }
    // The installed version, or the newest before it when it has no notes; in the other lists, the first group.
    function showFirstGroup() {
      const groups = sortGroups([...new Set(entries.flatMap(groupsOf))]);
      const installed = listKey === 'version' && groups.find(version => compareVersions(version, updateCheck.installedVersion) <= 0);
      openGroup = installed || groups[0];
      shownType = EVERY_TYPE;
      render();
    }
    function showSearch() {
      if (!entries.length) return;
      if (!searchBox.value) { showFirstGroup(); return; }
      openGroup = EVERY_GROUP;
      shownType = EVERY_TYPE;
      render();
    }
    ['keydown', 'keyup', 'keypress'].forEach(type => searchBox.addEventListener(type, event => event.stopPropagation()));   // typing must not trigger the site's keys
    searchBox.addEventListener('input', () => {
      clearTimeout(searchTimer);
      searchTimer = setTimeout(showSearch, SEARCH_PAUSE_MS);
    });
    listSelect.addEventListener('change', () => {
      listKey = listSelect.value;
      showSearch();
    });

    function showInstalledVersion() {
      searchBox.value = '';
      listSelect.value = listKey = 'version';
      showFirstGroup();
    }
    function load() {
      tools.hidden = true;
      changes.replaceChildren(el('p', '', 'Loading…'));
      fetchChangelog()
        .then(changelog => {
          prepare(changelog);
          tools.hidden = false;
          showInstalledVersion();
        })
        .catch(e => {
          console.warn('[delve] could not load changelog-index.json; what\'s new unavailable', e);
          changes.replaceChildren(el('p', '', "Couldn't load the changelog. Check your connection and try again."));
        });
    }

    return {
      view,
      open() {
        view.hidden = false;
        back.focus({ preventScroll: true });
        if (entries.length) showInstalledVersion(); else load();
      },
    };
  }
