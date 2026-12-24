  // ---------------------------------------------------------------------------
  // Cable box program view (I in the guide): the guide's top bar and picture, the highlighted program's title, time
  // slot, channel and rating, its whole description, and a strip of action buttons (Back, Other Airtimes, Watch while it airs, and Favorite).
  // Opened without a program it is the channel's own screen, with the channel's whole description
  // and a button to its listings.
  // 03-cablebox.js returns before this file runs; it calls this hoisted function, so nothing here may sit outside it.
  // ---------------------------------------------------------------------------
  function startCableProgramView({ schedule, favorites, watch, openAirtimes, openListings, closed }) {
    const REFRESH_MS = 15000;
    const LOGO_URL = '/brand/pixel/weatherstar/spelunkr.svg';
    const VIEW_CSS = `
.delve-cablebox-program {
  --u: var(--cb-u);
  position: fixed; inset: var(--cb-top) var(--cb-left); z-index: 2147483645; visibility: visible !important; display: grid; grid-template-rows: 45% 1fr 24%;
  background: var(--cb-bar); color: var(--cb-text); font: var(--cb-weight) var(--cb-size-text) / 1.25 var(--cb-font);
  text-align: left;
}
.delve-cablebox-program[hidden] { display: none; }
.delve-cablebox-program-top { display: grid; grid-template-columns: 57.5% 1fr; min-height: 0; background: #000; }
.delve-cablebox-program-panel { display: grid; grid-template-rows: 43% 1fr; min-height: 0; }
.delve-cablebox-program-bar {
  display: flex; align-items: last baseline; gap: calc(var(--u) * 2); padding: 0 calc(var(--u) * 2.4) calc(var(--u) * 1.2);
  background: var(--cb-bar); border-bottom: var(--cb-divider-width) solid var(--cb-divider);
}
.delve-cablebox-program-name { flex: 1; font-size: var(--cb-size-name); line-height: 1; }
.delve-cablebox-program-logo { height: calc(var(--u) * 8); image-rendering: pixelated; }
.delve-cablebox-program-info {
  display: grid; grid-template-columns: 1fr auto; align-content: start; gap: calc(var(--u) * 0.2) calc(var(--u) * 2);
  padding: calc(var(--u) * 0.8) calc(var(--u) * 2.4); background: linear-gradient(var(--cb-info-dark), var(--cb-info-light));
  color: var(--cb-info-text); line-height: 1.1; min-height: 0; overflow: hidden;
}
.delve-cablebox-program-title, .delve-cablebox-program-slot, .delve-cablebox-program-channel-text > div { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.delve-cablebox-program-title { grid-column: 1 / 3; color: var(--cb-highlight); }
.delve-cablebox-program-mature { width: 1.2em; height: 1.2em; }
.delve-cablebox-program-mature[hidden] { display: none; }
.delve-cablebox-program-channel { grid-column: 1 / 3; display: flex; align-items: center; gap: calc(var(--u) * 1.2); }
.delve-cablebox-program-channel-icon { flex: none; width: calc(var(--u) * 7.2); height: calc(var(--u) * 7.2); }
.delve-cablebox-program-channel-text { min-width: 0; }
.delve-cablebox-program-channel-desc {
  grid-column: 1 / 3; display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2; overflow: hidden;
  font-size: var(--cb-size-hint); line-height: 1.15;
}
@media (max-aspect-ratio: 1) { html:not(.delve-cablebox-aspect) .delve-cablebox-program-channel-desc { -webkit-line-clamp: none; } }
.delve-cablebox-program-desc {
  padding: calc(var(--u) * 2) calc(var(--u) * 2.4); border-top: var(--cb-divider-width) solid var(--cb-divider);
  min-height: 0; overflow: hidden;
}
.delve-cablebox-program-actions {
  display: flex; flex-direction: column; justify-content: center; gap: calc(var(--u) * 1.2); padding: 0 calc(var(--u) * 2.4);
  background: linear-gradient(var(--cb-hints-top), var(--cb-hints-bottom)); border-top: var(--cb-divider-width) solid var(--cb-divider);
}
.delve-cablebox-program-buttons { display: flex; gap: calc(var(--u) * 1.2); }
.delve-cablebox-program-button {
  display: flex; align-items: center; justify-content: center; box-sizing: border-box; width: calc(var(--u) * 9.5); height: calc(var(--u) * 8.5);
  background: var(--cb-bar); border: var(--cb-line-width) solid var(--cb-divider); border-radius: calc(var(--u) * 1);
}
.delve-cablebox-program-button > svg { width: 60%; height: 60%; }
html.delve-cablebox:is(.delve-cablebox-program-open, .delve-cablebox-airtimes-open, .delve-cablebox-list-open) .stage-video-wrap {
  left: calc(var(--cb-left) + var(--cb-width) * 0.575) !important; top: var(--cb-top) !important; right: auto !important; bottom: auto !important;
  width: calc(var(--cb-width) * 0.425) !important; height: calc(var(--cb-height) * 0.45) !important; box-sizing: border-box !important;
}
.delve-cablebox-program-button--on { background: var(--cb-highlight); color: var(--cb-highlight-text); }
`;
    const SVG = 'http://www.w3.org/2000/svg';
    const ICONS = {   // [tag, attributes] on a 24-unit square
      back: [['path', { d: 'M9 13L4 8l5-5' }], ['path', { d: 'M4 8h10.5a5.5 5.5 0 0 1 0 11H11' }]],
      airtimes: [['path', { d: cableClockPath(), fill: 'currentColor', stroke: 'none' }]],
      listings: [['path', { d: cableListByChannelPath(), fill: 'currentColor', stroke: 'none' }]],
      watch: [['path', { d: 'M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z' }], ['circle', { cx: 12, cy: 12, r: 3, fill: 'currentColor' }]],
      favorite: [['path', { d: cableHeartPath(), fill: 'currentColor' }]],
    };
    const ACTIONS = {
      back: { get label() { return shown.backLabel; }, press: () => leave() },
      airtimes: {
        label: 'View upcoming times for this title',
        press: () => { const { channel, program } = shown; openAirtimes({ channel, program }, closeForNow()); },
      },
      listings: {
        label: 'View listings for this channel',
        press: () => { const { channel } = shown; openListings(channel, closeForNow()); },
      },
      watch: { label: 'Watch this channel', press: () => { const channel = shown.channel; close(); watch(channel); } },
      favorite: {
        get label() {
          const { id, name, dial } = shown.channel, channelName = name || 'channel ' + dial;
          return favorites.has(id) ? 'Remove ' + channelName + ' from favorites' : 'Add ' + channelName + ' to favorites';
        },
        press: () => { favorites.toggle(shown.channel.id); render(); },
      },
    };

    const clockTime = cableClockTime;
    const node = (tag, className, text) => {
      const element = document.createElement(tag);
      if (className) element.className = className;
      if (text != null) element.textContent = text;
      return element;
    };
    function icon(name) {
      const svg = document.createElementNS(SVG, 'svg');
      svg.setAttribute('viewBox', '0 0 24 24');
      svg.setAttribute('fill', 'none');
      svg.setAttribute('stroke', 'currentColor');
      svg.setAttribute('stroke-width', '2.6');
      svg.setAttribute('stroke-linecap', 'round');
      svg.setAttribute('stroke-linejoin', 'round');
      svg.setAttribute('aria-hidden', 'true');
      for (const [tag, attributes] of ICONS[name]) {
        const shape = document.createElementNS(SVG, tag);
        for (const attribute in attributes) shape.setAttribute(attribute, attributes[attribute]);
        svg.appendChild(shape);
      }
      return svg;
    }

    let view = null, parts = null, shown = null, selected = 'back', refreshTimer = 0;
    function ensureView() {
      if (view || !document.body) return view;
      const style = document.createElement('style');
      style.textContent = VIEW_CSS;
      root.appendChild(style);
      parts = {
        clock: node('span', 'delve-cablebox-program-clock'),
        title: node('div', 'delve-cablebox-program-title'),
        slot: node('div', 'delve-cablebox-program-slot'),
        mature: cableMatureIcon('delve-cablebox-program-mature'),
        channel: node('div', 'delve-cablebox-program-channel'),
        channelDesc: node('div', 'delve-cablebox-program-channel-desc'),
        desc: node('div', 'delve-cablebox-program-desc'),
        buttons: node('div', 'delve-cablebox-program-buttons'),
        label: node('div', 'delve-cablebox-program-label'),
      };
      const logo = node('img', 'delve-cablebox-program-logo');
      logo.src = LOGO_URL;
      logo.alt = '';
      const bar = node('div', 'delve-cablebox-program-bar');
      bar.append(node('span', 'delve-cablebox-program-name', 'Spelunkr'), parts.clock, logo);
      const info = node('div', 'delve-cablebox-program-info');
      info.append(parts.title, parts.slot, parts.mature, parts.channel, parts.channelDesc);
      const panel = node('div', 'delve-cablebox-program-panel');
      panel.append(bar, info);
      const top = node('div', 'delve-cablebox-program-top');
      top.append(panel, node('div'));
      const actions = node('div', 'delve-cablebox-program-actions');
      actions.append(parts.buttons, parts.label);
      view = node('div', 'delve-cablebox-program');
      view.hidden = true;
      view.append(top, parts.desc, actions);
      document.body.appendChild(view);
      return view;
    }
    const airing = program => !!program && program.start <= Date.now() && !(program.end <= Date.now());
    const buttonNames = () => ['back', shown.program ? 'airtimes' : 'listings', (!shown.program || airing(shown.program)) && 'watch', 'favorite'].filter(Boolean);
    // The description, then the year, director and stars in brackets.
    function description(details) {
      const extras = [];
      if (details.year) extras.push(details.year);
      if (details.director) extras.push('Directed by ' + details.director);
      if (details.stars && details.stars.length) extras.push('with ' + details.stars.join(', '));
      return [details.description || '', extras.length ? '(' + extras.join(', ') + '.)' : ''].filter(Boolean).join(' ');
    }
    function render() {
      if (!shown || !isOpen()) return;
      const { channel, program } = shown;
      const details = (program && schedule.programDetails(channel, program.title, render)) || {};
      parts.clock.textContent = clockTime(new Date());
      parts.title.textContent = program ? program.title : '';
      parts.slot.textContent = !program ? '' : Number.isFinite(program.end)
        ? clockTime(new Date(program.start)) + ' - ' + clockTime(new Date(program.end)) : clockTime(new Date(program.start));
      parts.mature.toggleAttribute('hidden', !details.mature);   // an svg has no .hidden property
      const channelText = node('div', 'delve-cablebox-program-channel-text');
      channelText.append(node('div', '', String(channel.dial)), node('div', '', channel.name));
      parts.channel.replaceChildren(...[cableChannelIcon(channel, 'delve-cablebox-program-channel-icon'), channelText].filter(Boolean));
      parts.channelDesc.textContent = program ? channel.description : '';
      parts.desc.textContent = program ? description(details) : channel.description;
      const names = buttonNames();
      if (!names.includes(selected)) selected = 'back';   // Watch goes when the program ends
      parts.buttons.replaceChildren(...names.map(name => {
        const button = node('div', 'delve-cablebox-program-button' + (name === selected ? ' delve-cablebox-program-button--on' : ''));
        button.appendChild(icon(name));
        return button;
      }));
      parts.label.textContent = ACTIONS[selected].label;
    }
    // goBack: opens the screen this one replaced; without it, the screen underneath shows again.
    function open(channel, program, { backLabel = 'Go back to the guide', goBack = null, button = 'back' } = {}) {
      if (!ensureView()) return;
      shown = { channel, program, backLabel, goBack };
      selected = button;
      document.body.appendChild(view);   // over the screens already open
      root.classList.add('delve-cablebox-program-open');
      view.hidden = false;
      render();
      clearInterval(refreshTimer);
      refreshTimer = setInterval(render, REFRESH_MS);
    }
    function close() {
      if (!isOpen()) return;
      clearInterval(refreshTimer);
      shown = null;
      root.classList.remove('delve-cablebox-program-open');
      view.hidden = true;
      closed();
    }
    // Closes, and returns what opens it again on the same button.
    function closeForNow() {
      const { channel, program, backLabel, goBack } = shown, button = selected;
      close();
      return () => open(channel, program, { backLabel, goBack, button });
    }
    function leave() {
      const { goBack } = shown;
      close();
      if (goBack) goBack();
    }
    const isOpen = () => !!view && !view.hidden;

    // A key while the view is open.
    function key(name) {
      if (name === 'i' || name === 'I' || name === 'Escape') leave();
      else if (name === 'ArrowLeft' || name === 'ArrowRight') {
        const names = buttonNames();
        selected = names[names.indexOf(selected) + (name === 'ArrowRight' ? 1 : -1)] || selected;
        render();
      } else if (name === 'Enter') ACTIONS[selected].press();
    }
    return { open, close, isOpen, key };
  }

  // The TV-MA rating mark for the guide and the program view: the letters are cut out of a rounded square in the text color.
  function cableMatureIcon(className) {
    const SVG = 'http://www.w3.org/2000/svg';
    const square = 'M160 0H1772A160 160 0 0 1 1932 160V1772A160 160 0 0 1 1772 1932H160A160 160 0 0 1 0 1772V160A160 160 0 0 1 160 0Z';
    const letters = 'M163 382H913V436H636V690H441V436H163Z'
      + 'M958 382H1164L1365 616L1568 382H1770L1454 690H1271Z'
      + 'M131 777H407L572 1384L736 777H1010V1549H833V902L662 1549H478L307 902V1549H131Z'
      + 'M1058 1549L1381 777H1596L1917 1549H1712L1652 1391H1318L1256 1549Z'
      + 'M1369 1257L1487 954L1601 1257Z';
    const svg = document.createElementNS(SVG, 'svg');
    svg.setAttribute('class', className);
    svg.setAttribute('viewBox', '0 0 1932 1932');
    svg.setAttribute('role', 'img');
    svg.setAttribute('aria-label', 'TV-MA');
    const path = document.createElementNS(SVG, 'path');
    path.setAttribute('d', square + letters);
    path.setAttribute('fill', 'currentColor');
    path.setAttribute('fill-rule', 'evenodd');
    svg.appendChild(path);
    return svg;
  }
  // A channel's pixel icon from the lineup, drawn as the site draws it; null when the channel has none.
  function cableChannelIcon(channel, className) {
    const rows = channel.logomark && channel.logomark.type === 'pixel' && Array.isArray(channel.logomark.rows) ? channel.logomark.rows : null;
    if (!rows || !rows.length || rows.some(line => typeof line !== 'string' || line.length !== rows.length)) return null;
    const colors = cableIconColors(channel.color);
    const SVG = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(SVG, 'svg');
    svg.setAttribute('viewBox', '0 0 ' + rows.length + ' ' + rows.length);
    svg.setAttribute('shape-rendering', 'crispEdges');
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('class', className);
    rows.forEach((line, y) => {
      for (let x = 0; x < line.length;) {
        let end = x + 1;
        while (end < line.length && line[end] === line[x]) end++;
        if (line[x] !== '.') {
          const run = document.createElementNS(SVG, 'rect');
          run.setAttribute('x', x); run.setAttribute('y', y); run.setAttribute('width', end - x); run.setAttribute('height', 1);
          run.setAttribute('fill', colors[line[x]] || colors.p);
          svg.appendChild(run);
        }
        x = end;
      }
    });
    return svg;
  }
  // The site's icon colors by letter: fixed ones, plus the channel color (c), a shade (d) and a light (l) of it.
  function cableIconColors(color) {
    const base = /^#[0-9a-f]{6}$/i.test(color || '') ? color.toLowerCase() : '#666666';
    const [red, green, blue] = [1, 3, 5].map(at => parseInt(base.slice(at, at + 2), 16) / 255);
    const max = Math.max(red, green, blue), spread = max - Math.min(red, green, blue);
    let sixth = 0;
    if (spread) sixth = max === red ? (green - blue) / spread + (green < blue ? 6 : 0) : max === green ? (blue - red) / spread + 2 : (red - green) / spread + 4;
    const hue = sixth * 60, saturation = max ? spread / max : 0;
    const hex = (h, s, v) => '#' + [5, 3, 1].map(shift => {
      const k = (shift + h / 60) % 6;
      return Math.round(255 * (v - v * s * Math.max(0, Math.min(k, 4 - k, 1)))).toString(16).padStart(2, '0');
    }).join('');
    const hueToward = (toward, step) => {
      const turn = (toward - hue + 540) % 360 - 180;
      return (hue + Math.sign(turn) * Math.min(step, Math.abs(turn)) + 360) % 360;
    };
    return {
      k: '#0b0f26', n: '#2a3580', s: '#8899cc', p: '#e8eaf0', g: '#ffd740', o: '#d2500c', r: '#c8143c', h: '#1b7a3a', c: base,
      d: hex(hueToward(255, 14), Math.min(1, saturation * 1.1), max * 0.6),
      l: hex(hueToward(50, 10), saturation * 0.6, max + (1 - max) * 0.6),
    };
  }
