  // ---------------------------------------------------------------------------
  // Cable box guide info popup (I in the guide): the channel (logo, number, name, description) above the highlighted
  // program (title, mature tag, time slot, year, director, stars, whole description).
  // 03-cablebox.js returns before this file runs; it calls this hoisted function, so nothing here may sit outside it.
  // ---------------------------------------------------------------------------
  function startCableGuideInfo({ schedule }) {
    const INFO_CSS = `
.delve-cablebox-guide-info-popup {
  --gw: 100vw; --gh: 100vh; --gu: min(1vh, 0.75vw);
  position: fixed; inset: 0; z-index: 2147483647; visibility: visible !important; display: flex; align-items: center; justify-content: center;
  background: rgba(0, 0, 0, 0.6);
  color: #fff; font: 400 calc(var(--gu) * 3.4) / 1.3 'Arial Rounded MT Bold', 'Arial Rounded MT', 'Helvetica Rounded', 'Arial Black', Arial, sans-serif;
  text-shadow: calc(var(--gu) * 0.25) calc(var(--gu) * 0.25) 0 #000; text-align: left;
}
.delve-cablebox-guide-info-popup[hidden] { display: none; }
.delve-cablebox-guide-info-card {
  width: calc(var(--gw) * 0.7); max-height: calc(var(--gh) * 0.9); display: flex; flex-direction: column; overflow: hidden;
  background: #1d4068; border: 1px solid #fff; border-radius: calc(var(--gu) * 2.4);
}
.delve-cablebox-guide-info-channel-part {
  display: grid; grid-template-columns: auto 1fr; gap: calc(var(--gu) * 0.6) calc(var(--gu) * 2.4); align-items: center;
  padding: calc(var(--gu) * 2) calc(var(--gu) * 2.8); background: linear-gradient(#2a3f78, #4d6e9e); border-bottom: calc(var(--gu) * 0.4) solid #0d2140;
}
.delve-cablebox-guide-info-logomark { grid-row: span 2; width: calc(var(--gu) * 8); height: calc(var(--gu) * 8); }
.delve-cablebox-guide-info-big { font-size: calc(var(--gu) * 4.4); }
.delve-cablebox-guide-info-program { display: grid; gap: calc(var(--gu) * 1); padding: calc(var(--gu) * 2) calc(var(--gu) * 2.8); overflow: hidden; }
.delve-cablebox-guide-info-tag { margin-left: calc(var(--gu) * 1.6); padding: 0 calc(var(--gu) * 0.6); background: #c00; font-size: calc(var(--gu) * 2.6); vertical-align: middle; }
.delve-cablebox-guide-info-label { color: #b5c4dd; }
.delve-cablebox-guide-info-keys { padding: 0 calc(var(--gu) * 2.8) calc(var(--gu) * 2); font-size: calc(var(--gu) * 2.8); }
`;
    // The site's logo colors: fixed letters, plus the channel color (c), a shade (d) and a light (l) of it.
    const LOGO_COLORS = { k: '#0b0f26', n: '#2a3580', s: '#8899cc', p: '#e8eaf0', g: '#ffd740', o: '#d2500c', r: '#c8143c', h: '#1b7a3a' };
    function hsv(hex) {
      const [red, green, blue] = [1, 3, 5].map(at => parseInt(hex.slice(at, at + 2), 16) / 255);
      const max = Math.max(red, green, blue), spread = max - Math.min(red, green, blue);
      let hue = 0;
      if (spread) hue = max === red ? ((green - blue) / spread + (green < blue ? 6 : 0)) / 6 : max === green ? ((blue - red) / spread + 2) / 6 : ((red - green) / spread + 4) / 6;
      return [hue * 360, max ? spread / max * 100 : 0, max * 100];
    }
    function hex(hue, saturation, value) {
      saturation /= 100; value /= 100;
      const channel = shift => {
        const k = (shift + hue / 60) % 6;
        return Math.round(255 * (value - value * saturation * Math.max(0, Math.min(k, 4 - k, 1)))).toString(16).padStart(2, '0');
      };
      return '#' + channel(5) + channel(3) + channel(1);
    }
    const hueToward = (hue, toward, step) => {
      const turn = (toward - hue + 540) % 360 - 180;
      return (hue + Math.sign(turn) * Math.min(step, Math.abs(turn)) + 360) % 360;
    };
    function logoColors(color) {
      const base = /^#[0-9a-f]{6}$/i.test(color || '') ? color.toLowerCase() : '#666666';
      const [hue, saturation, value] = hsv(base);
      return {
        ...LOGO_COLORS, c: base,
        d: hex(hueToward(hue, 255, 14), Math.min(100, saturation * 1.1), value * 0.6),
        l: hex(hueToward(hue, 50, 10), saturation * 0.6, value + (100 - value) * 0.6),
      };
    }
    function logomark(channel) {
      const rows = channel.logomark && channel.logomark.type === 'pixel' && Array.isArray(channel.logomark.rows) ? channel.logomark.rows : null;
      if (!rows || !rows.length || rows.some(line => typeof line !== 'string' || line.length !== rows.length)) return null;
      const colors = logoColors(channel.color);
      const SVG = 'http://www.w3.org/2000/svg';
      const svg = document.createElementNS(SVG, 'svg');
      svg.setAttribute('viewBox', '0 0 ' + rows.length + ' ' + rows.length);
      svg.setAttribute('shape-rendering', 'crispEdges');
      svg.setAttribute('aria-hidden', 'true');
      svg.setAttribute('class', 'delve-cablebox-guide-info-logomark');
      rows.forEach((line, y) => {
        for (let x = 0; x < line.length;) {
          let end = x + 1;
          while (end < line.length && line[end] === line[x]) end++;
          if (line[x] !== '.') {
            const rect = document.createElementNS(SVG, 'rect');
            rect.setAttribute('x', x); rect.setAttribute('y', y); rect.setAttribute('width', end - x); rect.setAttribute('height', 1);
            rect.setAttribute('fill', colors[line[x]] || colors.p);
            svg.appendChild(rect);
          }
          x = end;
        }
      });
      return svg;
    }

    const clockTime = date => (date.getHours() % 12 || 12) + ':' + String(date.getMinutes()).padStart(2, '0') + (date.getHours() < 12 ? 'a' : 'p');
    const node = (tag, className, text) => {
      const element = document.createElement(tag);
      if (className) element.className = className;
      if (text != null) element.textContent = text;
      return element;
    };

    let popup = null, card = null, shown = null;
    function ensurePopup() {
      if (popup || !document.body) return popup;
      const style = document.createElement('style');
      style.textContent = INFO_CSS;
      root.appendChild(style);
      card = node('div', 'delve-cablebox-guide-info-card');
      popup = node('div', 'delve-cablebox-guide-info-popup');
      popup.hidden = true;
      popup.appendChild(card);
      document.body.appendChild(popup);
      return popup;
    }
    function render() {
      if (!shown || !popup || popup.hidden) return;
      const { channel, program } = shown;
      const channelPart = node('div', 'delve-cablebox-guide-info-channel-part');
      const logo = logomark(channel);
      if (logo) channelPart.appendChild(logo);
      channelPart.append(node('div', 'delve-cablebox-guide-info-big', channel.dial + ' ' + channel.name), node('div', '', channel.description || ''));
      if (!logo) channelPart.style.gridTemplateColumns = '1fr';
      const programPart = node('div', 'delve-cablebox-guide-info-program');
      if (program) {
        const details = schedule.programDetails(channel, program.title, render) || {};
        const title = node('div', 'delve-cablebox-guide-info-big', program.title);
        if (details.mature) title.appendChild(node('span', 'delve-cablebox-guide-info-tag', 'TV-MA'));
        const slot = Number.isFinite(program.end) ? clockTime(new Date(program.start)) + ' - ' + clockTime(new Date(program.end)) : clockTime(new Date(program.start));
        programPart.append(title, node('div', '', slot + (details.year ? '   (' + details.year + ')' : '')));
        const labeled = (label, text) => {
          const line = node('div');
          line.append(node('span', 'delve-cablebox-guide-info-label', label + ' '), text);
          return line;
        };
        if (details.director) programPart.appendChild(labeled('Director:', details.director));
        if (details.stars && details.stars.length) programPart.appendChild(labeled('Stars:', details.stars.join(', ')));
        if (details.description) programPart.appendChild(node('div', '', details.description));
      }
      card.replaceChildren(channelPart, programPart, node('div', 'delve-cablebox-guide-info-keys', 'I/Esc - Close'));
    }
    function open(channel, program) {
      if (!ensurePopup()) return;
      shown = { channel, program };
      popup.hidden = false;
      render();
    }
    function close() {
      shown = null;
      if (popup) popup.hidden = true;
    }
    return { open, close, isOpen: () => !!popup && !popup.hidden };
  }

