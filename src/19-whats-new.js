  // ---------------------------------------------------------------------------
  // What's new. Delve's changelog inside the Delve menu's window: the versions on the left, under a Back button that stays
  // in view, and the chosen version's changes on the right. CHANGELOG.md is fetched from GitHub until one fetch succeeds.
  // ---------------------------------------------------------------------------
  const CHANGELOG_CSS = `
/* The program list's window. */
.delve-changelog-scrim { position: fixed; inset: 0; z-index: 2147483002; display: flex; align-items: flex-start; justify-content: center; padding: 6vh var(--space-4, 16px) 0; box-sizing: border-box; background: rgba(0, 0, 0, .6); }
.delve-changelog-scrim[hidden] { display: none; }
.delve-changelog { display: flex; flex-direction: column; width: min(640px, 100%); height: min(84vh, 680px); box-sizing: border-box; padding: var(--space-4, 16px); background: var(--bg-deep, #060b1e); color: var(--text, #e8eaf0); border: 1px solid var(--border-color, rgb(38, 82, 178)); font-family: var(--font-mono, "Courier New", monospace); font-size: 14px; line-height: 1.4; }
html.theme-8s .delve-changelog { background: var(--8s-box); border: 0; box-shadow: var(--8s-ring-thin), 0 0 0 1px #141414; }
.delve-changelog-note { opacity: .75; }

/* Only the version list scrolls, so Back stays in view. */
.delve-news-side { display: flex; flex-direction: column; min-width: 0; min-height: 0; background: var(--menu-deep); }
.delve-news-side > .delve-menu-nav:first-child { flex: none; border-bottom: 1px solid var(--menu-line); }
.delve-news-back { color: var(--menu-gold); }
.delve-news-versions { flex: 1; min-height: 0; overflow-y: auto; scrollbar-color: var(--menu-line) var(--menu-deep); }
.delve-news-versions > * { flex: none; }
.delve-news-changes h3 { margin: 0; color: var(--menu-gold); font-size: 24px; font-weight: normal; }
.delve-news-changes h4 { margin: 20px 0 8px; color: var(--cyan, #00ccdd); font-size: 17px; font-weight: normal; }
.delve-news-changes p { margin: 0; }
.delve-news-changes ul { margin: 0; padding-left: 1.2em; }
.delve-news-changes li { margin-bottom: 10px; font-size: 16px; }
@media (max-width: 700px) {
  .delve-news-side { flex: none; flex-direction: row; }
  .delve-news-side > .delve-menu-nav { display: flex; flex-direction: row; }
  .delve-news-side > .delve-menu-nav:first-child { border-right: 1px solid var(--menu-line); border-bottom: 0; }
  .delve-news-versions { min-width: 0; overflow: auto hidden; }
  .delve-news-versions > * { white-space: nowrap; }
}
`;

  // The Cable box's Messages page uses this too, and 14-cablebox.js returns before this file runs.
  function fetchChangelog() {
    const CHANGELOG_URL = 'https://raw.githubusercontent.com/tau-samsara/delve/main/CHANGELOG.md';
    return new Promise((resolve, reject) => GM_xmlhttpRequest({
      method: 'GET', url: CHANGELOG_URL,
      onload: r => { if (r.status < 300) resolve(r.responseText); else reject(new Error('HTTP ' + r.status)); },
      onerror: reject,
    }));
  }

  function createWhatsNew(goBack) {
    const view = el('div', 'delve-menu-body delve-news'), side = el('div', 'delve-news-side'), backRow = el('div', 'delve-menu-nav');
    const versionList = el('nav', 'delve-menu-nav delve-news-versions'), changes = el('div', 'delve-menu-scroll delve-news-changes');
    const back = menuButton('delve-news-back', '‹ Back', goBack);
    versionList.setAttribute('role', 'tablist');
    versionList.setAttribute('aria-label', 'Versions');
    changes.setAttribute('role', 'tabpanel');
    changes.setAttribute('aria-label', "What's new");
    backRow.append(back);
    side.append(backRow, versionList);
    view.append(side, changes);
    view.hidden = true;
    let loaded = false;

    function showVersion({ name, date, sections }, tab) {
      for (const other of versionList.children) other.setAttribute('aria-selected', String(other === tab));
      changes.replaceChildren(el('h3', '', name), el('p', 'delve-menu-note', date), ...sections.flatMap(section => {
        const list = el('ul');
        list.append(...section.changes.map(change => el('li', '', change)));
        return [el('h4', '', section.name), list];
      }));
      changes.scrollTop = 0;
    }

    function showVersions(versions) {
      const { installedVersion } = updateCheck;
      versionList.replaceChildren(...versions.map(version => {
        const tab = menuButton('delve-news-version', '', () => showVersion(version, tab));
        tab.setAttribute('role', 'tab');
        tab.append(el('span', '', version.name.replace(/^Versions? /, '').replace(' to ', '–')));
        if (version.name === 'Version ' + installedVersion) tab.append(el('span', 'delve-menu-new', 'Yours'));
        return tab;
      }));
      versionList.firstChild.click();
    }

    function load() {
      changes.replaceChildren(el('p', '', 'Loading…'));
      fetchChangelog()
        .then(changelog => {
          const versions = cableMessagesFrom(changelog);
          if (!versions.length) throw new Error('no versions');
          showVersions(versions);
          loaded = true;
        })
        .catch(e => {
          console.warn('[delve] could not load CHANGELOG.md; what\'s new unavailable', e);
          changes.replaceChildren(el('p', '', "Couldn't load the changelog. Check your connection and try again."));
        });
    }

    return {
      view,
      open() {
        view.hidden = false;
        back.focus({ preventScroll: true });
        if (!loaded) load();
      },
    };
  }
