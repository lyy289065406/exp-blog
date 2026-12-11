(() => {
  'use strict';

  const section = document.querySelector('[data-responsive-list]');
  if (!section) return;
  const grid = section.querySelector('.grid');
  const isPosts = section.dataset.responsiveList === 'posts';

  const postCard = post => {
    const card = document.createElement('a');
    card.className = 'card post-card' + (post.locked ? ' card-locked' : '');
    card.href = post.path;
    card.innerHTML = '<div class="card-body"><small></small><h3></h3><p></p><div class="meta"></div></div>';
    card.querySelector('small').textContent = post.categories.join(' / ') || '文章';
    card.querySelector('h3').textContent = (post.locked ? '🔒 ' : '') + post.title;
    card.querySelector('p').textContent = post.summary;
    card.querySelector('.meta').textContent = [post.date, ...post.tags].join(' · ');
    if (post.image) {
      const image = document.createElement('img');
      image.className = 'cover';
      image.dataset.src = post.image;
      image.alt = '';
      image.loading = 'lazy';
      image.decoding = 'async';
      card.prepend(image);
    }
    return card;
  };

  const start = cards => {
    if (!cards.length) return;
    const ad = grid.querySelector('.ad-feed');
    const highlights = document.querySelector('[data-home-highlights]');
    let pager = section.querySelector('.pagination');
    if (!pager) {
      pager = document.createElement('nav');
      pager.className = 'pagination';
      section.append(pager);
    }
    pager.setAttribute('aria-label', isPosts ? '文章分页' : '公开项目分页');
    // Keep the original ad node and its iframe alive across page changes.
    cards.forEach(card => { card.hidden = true; });
    if (isPosts) {
      grid.querySelectorAll('.post-card').forEach(card => card.remove());
      grid.append(...cards);
    }
    cards[0].hidden = false;
    let first = 0;
    let pageSize = 0;
    let resizeTimer;
    let slots = 1;
    let selected = [cards[0]];
    const mobile = matchMedia('(max-width: 850px)');
    const sizes = [10, 20, 30, 50];
    let mobileSize = 10;
    try {
      const saved = Number(localStorage.getItem('exp_mobile_page_size'));
      if (sizes.includes(saved)) mobileSize = saved;
    } catch { /* Storage is optional. */ }
    const sizeControl = document.createElement('label');
    sizeControl.className = 'pagination-size-control';
    sizeControl.append('每页显示 ');
    const sizeSelect = document.createElement('select');
    sizeSelect.setAttribute('aria-label', '每页卡片数');
    sizes.forEach(size => sizeSelect.add(new Option(String(size), String(size))));
    sizeSelect.value = String(mobileSize);
    sizeControl.append(sizeSelect, isPosts ? ' 篇文章' : ' 个仓库');
    grid.before(sizeControl);

    const requestedIndex = () => {
      const value = Number(new URL(location.href).searchParams.get('list'));
      return Number.isSafeInteger(value) && value > 0 ? value - 1 : Number(section.dataset.start) || 0;
    };
    const urlFor = index => {
      const url = new URL(location.href);
      url.searchParams.set('list', String(index + 1));
      return url.pathname + url.search + url.hash;
    };
    const hasAd = () => ad && document.documentElement.dataset.adsUnavailable !== 'true' &&
      !ad.querySelector('[data-ad-status="unfilled"]');
    const calculateCapacity = () => {
      sizeControl.hidden = !mobile.matches;
      if (mobile.matches) return;
      const visible = selected[0] || cards[0];
      visible.hidden = false;
      const style = getComputedStyle(grid);
      const columns = Math.max(1, style.gridTemplateColumns.split(/\s+/).length);
      const gap = parseFloat(style.rowGap) || 0;
      const height = visible.getBoundingClientRect().height;
      if (!height) return;
      const mainTop = document.getElementById('workspace-main').getBoundingClientRect().top + scrollY;
      // Featured recommendations are an independent section above the home feed.
      const top = isPosts ? mainTop + 75 : grid.getBoundingClientRect().top + scrollY;
      const rows = Math.max(1, Math.floor((innerHeight - top - 100 + gap) / (height + gap)));
      slots = Math.max(1, columns * rows);
    };
    const render = (anchor, navigate = false) => {
      sizeControl.hidden = !mobile.matches;
      pageSize = mobile.matches ? mobileSize : Math.max(1, slots - (hasAd() ? 1 : 0));
      const total = Math.ceil(cards.length / pageSize);
      const current = Math.floor(Math.max(0, Math.min(anchor, cards.length - 1)) / pageSize);
      first = current * pageSize;
      selected.forEach(card => { card.hidden = true; });
      selected = cards.slice(first, first + pageSize);
      selected.forEach((card, index) => {
        card.hidden = false;
        card.style.order = String(index >= 4 && hasAd() ? index + 1 : index);
      });
      if (ad) {
        ad.hidden = !hasAd();
        ad.style.order = String(Math.min(4, selected.length));
      }
      if (highlights) highlights.hidden = first > 0;
      const status = document.createElement('span');
      status.className = 'pagination-status';
      status.setAttribute('role', 'status');
      status.textContent = `第 ${current + 1} / ${total} 页 · 每页 ${pageSize} ${isPosts ? '篇' : '项'} · 共 ${cards.length} ${isPosts ? '篇' : '项'}`;
      const links = document.createElement('div');
      links.className = 'pagination-links';
      const link = (page, label) => {
        const element = document.createElement('a');
        element.href = urlFor(page * pageSize);
        element.dataset.index = String(page * pageSize);
        element.textContent = label;
        if (page === current) {
          element.className = 'current';
          element.setAttribute('aria-current', 'page');
        }
        links.append(element);
      };
      if (current > 0) link(current - 1, '上一页');
      const pages = [...new Set([0, current - 1, current, current + 1, total - 1])]
        .filter(page => page >= 0 && page < total).sort((a, b) => a - b);
      pages.forEach((page, index) => {
        if (index && page - pages[index - 1] > 1) {
          const space = document.createElement('span');
          space.className = 'space';
          space.textContent = '…';
          links.append(space);
        }
        link(page, String(page + 1));
      });
      if (current + 1 < total) link(current + 1, '下一页');
      pager.replaceChildren(status, links);
      pager.hidden = total < 2;
      section.dataset.pageSize = String(pageSize);
      section.dataset.first = String(first);
      document.dispatchEvent(new Event('workspace:cardschange'));
      if (navigate) {
        history.pushState(null, '', urlFor(first));
        section.scrollIntoView({ block: 'start' });
      }
    };

    pager.addEventListener('click', event => {
      const link = event.target.closest('a[data-index]');
      if (!link || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || event.button) return;
      event.preventDefault();
      render(Number(link.dataset.index), true);
      pager.querySelector('[aria-current="page"]')?.focus({ preventScroll: true });
    });
    sizeSelect.addEventListener('change', () => {
      mobileSize = Number(sizeSelect.value);
      try { localStorage.setItem('exp_mobile_page_size', String(mobileSize)); } catch { /* Storage is optional. */ }
      render(first);
    });
    let mobileMode = mobile.matches;
    let viewportWidth = innerWidth;
    let viewportHeight = innerHeight;
    const resize = () => {
      if (viewportWidth === innerWidth && viewportHeight === innerHeight) return;
      viewportWidth = innerWidth;
      viewportHeight = innerHeight;
      const sameMobileMode = mobileMode && mobile.matches;
      mobileMode = mobile.matches;
      // Ignore mobile address-bar/keyboard height changes; mobile counts are user-selected.
      if (sameMobileMode) return;
      calculateCapacity();
      render(first);
    };
    addEventListener('resize', () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(resize, 300);
    });
    // Ad availability can change the reserved slot without measuring layout again.
    let adAvailable = !!hasAd();
    const syncAd = () => {
      const available = !!hasAd();
      if (available === adAvailable) return;
      adAvailable = available;
      render(first);
    };
    document.addEventListener('workspace:adsunavailable', syncAd);
    addEventListener('popstate', () => render(requestedIndex()));
    if (ad) new MutationObserver(syncAd).observe(ad, {
      subtree: true, attributes: true, attributeFilter: ['data-ad-status']
    });
    calculateCapacity();
    render(requestedIndex());
  };

  if (isPosts) {
    fetch(section.dataset.source).then(response => {
      if (!response.ok) throw new Error('Post feed unavailable');
      return response.json();
    }).then(posts => start(posts.map(postCard))).catch(() => {
      // The generated static cards and pagination remain usable when fetching fails.
    });
  } else {
    start([...grid.querySelectorAll('.repository-card')]);
  }
})();
