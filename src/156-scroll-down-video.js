  // ---------------------------------------------------------------------------
  // Scroll-down video: scrolling down the watch page, the site shrinks the video into a bar at the top left. With Video side
  // on Right it goes to the top right, and Scroll-down video size makes it larger. The site moves everything by inline styles
  // on every frame; Delve computes its own places the same way and writes them over the site's before the frame is drawn.
  // Only in the site's default look. Hoisted functions only; started by 62-start.js.
  // ---------------------------------------------------------------------------
  function scrollDownVideoSizes() {
    return [{ key: 'default', name: 'Default', scale: 1 }, { key: 'medium', name: 'Medium', scale: 1.35 }, { key: 'large', name: 'Large', scale: 1.7 }];
  }

  function startScrollDownVideo() {
    const VIDEO_SHAPE = 16 / 9;
    const TEXT_GAP = 18;               // px between the video and the bar's text
    const SOFT_EDGE = 24;              // px over which the video's bottom edge eases into place
    const MAX_GUIDE_SHARE = 0.45;      // of the guide's width, for an enlarged video
    const MIN_SHRINK_DISTANCE = 120;   // px of scrolling an enlarged video keeps for shrinking
    const BAR_TEXT = '.wd-ch, .wd-title, .wd-bar, .wd-next';

    let picture = null, scrollTop = 0, page = null, changedBar = false, warned = false;
    let siteWidth = 0, writtenTransform = '';   // the video's width as the site last placed it, and Delve's own last placing

    const clamp = (value, low = 0, high = 1) => Math.min(high, Math.max(low, value));
    const mix = (from, to, share) => from + (to - from) * share;
    const smooth = (value, low, high) => { const share = clamp((value - low) / (high - low)); return share * share * (3 - 2 * share); };
    const softFloor = value => value >= SOFT_EDGE ? value : value <= -SOFT_EDGE ? 0 : (value + SOFT_EDGE) ** 2 / (4 * SOFT_EDGE);
    const px = value => Math.round(value * 100) / 100 + 'px';
    const setStyle = (element, name, value) => { if (element && element.style.getPropertyValue(name) !== value) element.style.setProperty(name, value); };
    const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const isDefaultLook = () => !root.classList.contains('theme-spelunktv') && !root.classList.contains('stv-1997');
    const isOn = () => window.innerWidth > SITE_NARROW_MAX && isDefaultLook() && (settings.splitSide === 'right' || settings.scrollDownVideoSize !== 'default');
    const isAway = () => !!picture && picture.isConnected && picture.classList.contains('stage-pic--away');

    // Everything here is measured from the top of the page, so scrolling changes none of it.
    function measurePage() {
      const find = selector => document.querySelector(selector);
      const stage = find('.stage'), videoColumn = find('.stage-video-col'), videoBox = find('.stage-video-wrap'), guide = find('.guide-layer .tv-grid');
      if (!stage || !videoColumn || !videoBox || !guide) return null;
      scrollTop = Math.max(0, window.scrollY);
      const boxOf = element => { const { left, top, width, height } = element.getBoundingClientRect(); return { x: left, y: top + scrollTop, w: width, h: height }; };
      const box = boxOf(videoBox), guideStyle = getComputedStyle(guide), stageBox = boxOf(stage);
      const pictureWidth = Math.min(box.w, box.h * VIDEO_SHAPE), pictureHeight = pictureWidth / VIDEO_SHAPE;
      const rings = [...guideStyle.boxShadow.matchAll(/0px 0px 0px ([\d.]+)px/g)].map(match => Number(match[1]));
      return {
        width: root.clientWidth, height: root.clientHeight,
        box, column: boxOf(videoColumn), columnPadding: parseFloat(getComputedStyle(videoColumn).paddingTop) || 0,
        fullPicture: { x: box.x + (box.w - pictureWidth) / 2, y: box.y + (box.h - pictureHeight) / 2, w: pictureWidth, h: pictureHeight },
        stageBottom: stageBox.y + stageBox.h, guide: boxOf(guide), guideMargin: parseFloat(guideStyle.marginTop) || 0, ring: Math.max(0, ...rings),
      };
    }

    // Where the small picture goes, and between which scroll positions the video shrinks into it.
    function planBar({ scale, side }) {
      const { width, height, guide, guideMargin, ring, fullPicture, stageBottom, columnPadding } = page;
      const padding = height > 450 ? Math.max(8, columnPadding) : 8;
      const siteHeight = Math.round(clamp(Math.min(height * .25, guide.w * .32 / VIDEO_SHAPE + padding * 2), 96, 240)) - padding * 2;
      const landscapePhoneTop = height <= 500 && width > height ? page.box.y : 0;
      const pictureTop = Math.min(padding, fullPicture.y - landscapePhoneTop);
      const start = Math.max(stageBottom - height, landscapePhoneTop, fullPicture.y - pictureTop);
      const roomBelow = guide.y - guideMargin - start - MIN_SHRINK_DISTANCE - padding * 2;
      const largest = Math.min(guide.w * MAX_GUIDE_SHARE / VIDEO_SHAPE, fullPicture.h, roomBelow);
      const pictureHeight = Math.max(siteHeight, Math.min(Math.round(siteHeight * scale), Math.floor(largest)));
      const pictureWidth = pictureHeight * VIDEO_SHAPE, barHeight = pictureHeight + padding * 2;
      const left = guide.x - ring + padding, right = guide.x + guide.w + ring - padding;
      const small = { x: side === 'right' ? right - pictureWidth : left, y: padding, w: pictureWidth, h: pictureHeight };
      return { side, padding, barHeight, left, right, small, pictureTop, start, end: guide.y - guideMargin - barHeight };
    }

    const shrinkShare = progress => smooth(progress, 0, .85);
    const progressOf = plan => reducedMotion() ? 1 : clamp((scrollTop - plan.start) / (plan.end - plan.start));

    function pictureBottom(plan, progress) {
      const { fullPicture } = page, smallBottom = plan.small.y + plan.small.h;
      const overhangAt = scroll => fullPicture.y + fullPicture.h - scroll - smallBottom;
      if (scrollTop <= plan.start) return smallBottom + softFloor(overhangAt(scrollTop));
      const overhang = overhangAt(plan.start), startBottom = smallBottom + softFloor(overhang);
      const speed = -Math.min((plan.end - plan.start) * clamp((overhang + SOFT_EDGE) / (2 * SOFT_EDGE)), softFloor(overhang) * 3);
      const left = (1 - progress) ** 2;
      return smallBottom + (startBottom - smallBottom) * (1 + 2 * progress) * left + speed * progress * left;
    }

    function pictureAt(plan) {
      const progress = progressOf(plan);
      if (progress >= 1) return plan.small;
      const { box, fullPicture } = page, share = shrinkShare(progress);
      const top = mix(plan.pictureTop, plan.small.y, share);
      const h = Math.min(pictureBottom(plan, progress) - top, fullPicture.h), w = h * VIDEO_SHAPE;
      const left = mix(box.x, plan.left, share), room = mix(box.x + box.w, plan.right, share) - left - w;
      return { x: left + room * (plan.side === 'right' ? 1 + share : 1 - share) / 2, y: top, w, h };
    }

    // The site also glides the video between its full place and the bar, for a menu opened on the player.
    function glideShare(sitePicture) {
      const { width, transform } = picture.style;
      if (transform !== writtenTransform) siteWidth = parseFloat(width) * (parseFloat((/scale\(([\d.]+)\)/.exec(transform) || [])[1]) || 1);
      const distance = page.fullPicture.w - sitePicture.w;
      const share = distance > 1 ? clamp((page.fullPicture.w - siteWidth) / distance) : 1;
      return share > .999 ? 1 : share;   // the site rounds its sizes
    }

    function placePicture(plan) {
      const { fullPicture } = page, goal = pictureAt(plan);
      const share = glideShare(pictureAt(planBar({ scale: 1, side: 'left' })));
      const x = mix(fullPicture.x, goal.x, share), y = mix(fullPicture.y - scrollTop, goal.y, share), w = mix(fullPicture.w, goal.w, share);
      setStyle(picture, 'transform', `translate(${px(x)}, ${px(y)}) scale(${Math.round(w / parseFloat(picture.style.width) * 1e5) / 1e5})`);
      writtenTransform = picture.style.transform;
      picture.classList.toggle('stage-pic--docked', share === 1 && progressOf(plan) > .98);
      return goal;
    }

    // The bar's sizes, which the site otherwise writes only when they change.
    function sizeBar(bar, plan) {
      const { small, left, right, barHeight } = plan;
      const textLeft = plan.side === 'right' ? left : small.x + small.w + TEXT_GAP;
      const textWidth = right - left - small.w - TEXT_GAP;
      const isSlim = barHeight < 130, gap = isSlim ? TEXT_GAP : 28, nextMinimum = isSlim ? 200 : 230;
      let first = Math.round((textWidth - gap) * (isSlim ? .615 : .556));
      const isTall = textWidth - gap - first < nextMinimum;
      if (isTall) first = Math.round(textWidth - gap - Math.max(150, (textWidth - gap - first) * .85));
      const sizes = { h: barHeight, pw: small.w, ph: small.h, first, gap, words: textWidth, wx: textLeft, ww: textWidth };
      Object.entries(sizes).forEach(([name, value]) => setStyle(bar, '--' + name, px(value)));
      bar.dataset.shape = isSlim ? 'slim' : barHeight < 185 ? 'low' : 'full';
      bar.dataset.side = plan.side;
      if (isTall) bar.dataset.next = 'tall';
      else delete bar.dataset.next;
      const backButton = bar.querySelector('.wd-up');
      [['left', small.x], ['top', small.y], ['width', small.w], ['height', small.h]].forEach(([name, value]) => setStyle(backButton, name, px(value)));
    }

    function placeBar(bar, plan, shown) {
      const part = name => bar.querySelector('.wd-' + name);
      const { small, padding, start, end } = plan, { column, guide, ring } = page;
      const progress = progressOf(plan), share = shrinkShare(progress), bottom = shown.y + shown.h;
      const barBottom = bottom + (reducedMotion() ? padding : padding * smooth(scrollTop, start, start + Math.min(48, (end - start) / 3)));
      const edgeLeft = mix(column.x, guide.x - ring, share), edgeRight = mix(column.x + column.w, guide.x + guide.w + ring, share);
      setStyle(part('back'), 'height', px(barBottom));
      setStyle(part('box'), 'left', px(edgeLeft));
      setStyle(part('box'), 'width', px(edgeRight - edgeLeft));
      setStyle(part('box'), 'height', px(Math.max(barBottom, bottom + padding)));
      setStyle(part('black'), 'height', px(bottom));
      setStyle(part('line'), 'transform', `translate(${px(shown.x - 2)}, ${px(shown.y - 2)})`);
      setStyle(part('line'), 'width', px(shown.w + 4));
      setStyle(part('line'), 'height', px(shown.h + 4));
      if (page.guideMargin > 0 && scrollTop >= end) bar.dataset.lip = 'on';
      else delete bar.dataset.lip;
      setStyle(part('up'), 'visibility', progress > .98 ? 'visible' : 'hidden');

      const text = part('info');
      const pictureEdgeMove = plan.side === 'right' ? shown.x - small.x : shown.x + shown.w - small.x - small.w;
      setStyle(text, 'transform', `translate(${px(pictureEdgeMove)}, ${px((bottom - small.y - small.h + shown.y - small.y) / 2)})`);
      if (reducedMotion() || !text || text.style.visibility === 'hidden') return;
      const opacity = clamp((progress - .92) / .08);
      text.querySelectorAll(BAR_TEXT).forEach(line => {
        setStyle(line, 'opacity', String(Math.round(opacity * 1000) / 1000));
        setStyle(line, 'visibility', opacity > 0 ? 'visible' : 'hidden');
      });
    }

    const pictureWatcher = new MutationObserver(() => place());
    // Switched off with the bar on screen, it writes the site's own places back once.
    function place() {
      if (!isAway()) { changedBar = false; return; }
      if (!isOn() && !changedBar) return;
      page = page || measurePage();
      if (!page) return;
      const { scale } = isOn() ? scrollDownVideoSizes().find(({ key }) => key === settings.scrollDownVideoSize) : { scale: 1 };
      const plan = planBar({ scale, side: isOn() ? settings.splitSide : 'left' });
      const bar = document.querySelector('.watch-dock'), shown = placePicture(plan);
      if (bar) {
        sizeBar(bar, plan);
        placeBar(bar, plan, shown);
      }
      // The guide's time header stops below the bar; the site sets 0 while the video is back in its full place.
      if (parseFloat(root.style.getPropertyValue('--dock-h')) > 0) setStyle(root, '--dock-h', px(plan.barHeight + page.guideMargin));
      changedBar = isOn();
      pictureWatcher.takeRecords();
    }

    function measureAgain() {
      page = null;
      place();
    }
    const sizeWatcher = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(measureAgain);

    function watchPicture(found) {
      picture = found;
      page = null;
      pictureWatcher.disconnect();
      if (sizeWatcher) sizeWatcher.disconnect();
      if (!picture) return;
      pictureWatcher.observe(picture, { attributes: true, attributeFilter: ['style'] });
      if (sizeWatcher) document.querySelectorAll('.app, .stage, .stage-video-wrap, .guide-layer .tv-grid').forEach(element => sizeWatcher.observe(element));
    }

    function ensure() {
      const found = document.querySelector('.stage-pic');
      if (!found && !warned && isOn() && document.querySelector('.app--watch .stage-video-wrap')) {
        warned = true;
        console.warn('[delve] .stage-pic not found; Scroll-down video size and side unavailable');
      }
      if (found !== picture) watchPicture(found);
    }

    window.addEventListener('scroll', () => { scrollTop = Math.max(0, window.scrollY); }, { passive: true });
    window.addEventListener('resize', measureAgain);
    return { ensure, apply: measureAgain };
  }
