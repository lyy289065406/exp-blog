(() => {
  'use strict';

  const root = document.documentElement;
  const body = document.body;
  const get = id => document.getElementById(id);
  const cookie = (name, value) => {
    document.cookie = name + '=' + value + '; Path=/; Max-Age=31536000; SameSite=Lax';
  };

  const applyCovers = () => {
    if (root.dataset.cover === 'on') {
      document.querySelectorAll('.card:not([hidden]) img.cover[data-src]').forEach(image => {
        if (!image.hasAttribute('src')) image.src = image.dataset.src;
      });
    }
  };
  const cover = get('cover-toggle');
  cover.checked = root.dataset.cover === 'on';
  cover.addEventListener('change', () => {
    root.dataset.cover = cover.checked ? 'on' : 'off';
    cookie('exp_cover', root.dataset.cover);
    applyCovers();
  });
  applyCovers();
  document.addEventListener('workspace:cardschange', applyCovers);

  const density = get('density');
  density.value = root.dataset.density;
  density.addEventListener('change', () => {
    root.dataset.density = density.value;
    cookie('exp_density', density.value);
  });

  const mobile = matchMedia('(max-width: 850px)');
  const navToggle = get('nav-toggle');
  if (/(?:^|;\s*)exp_nav=off(?:;|$)/.test(document.cookie)) body.classList.add('nav-hidden');
  const syncNav = () => {
    const expanded = mobile.matches ? body.classList.contains('nav-open') : !body.classList.contains('nav-hidden');
    navToggle.setAttribute('aria-expanded', String(expanded));
  };
  syncNav();
  const wechatToggle = get('wechat-toggle');
  const wechatCard = get('wechat-card');
  if (wechatToggle && wechatCard) {
    const nativePopover = typeof wechatCard.showPopover === 'function';
    let closeTimer;
    const isOpen = () => nativePopover ? wechatCard.matches(':popover-open') : wechatCard.classList.contains('is-open');
    const position = () => {
      const trigger = wechatToggle.getBoundingClientRect();
      const height = wechatCard.offsetHeight || 260;
      wechatCard.style.left = Math.max(8, Math.min(trigger.right + 10, innerWidth - 216)) + 'px';
      wechatCard.style.top = Math.max(8, Math.min(trigger.top, innerHeight - height - 8)) + 'px';
    };
    const setOpen = open => {
      clearTimeout(closeTimer);
      if (nativePopover) {
        if (open && !isOpen()) wechatCard.showPopover();
        if (!open && isOpen()) wechatCard.hidePopover();
      } else {
        wechatCard.classList.toggle('is-open', open);
      }
      wechatToggle.setAttribute('aria-expanded', String(isOpen()));
      if (open) position();
    };
    const scheduleClose = () => {
      clearTimeout(closeTimer);
      closeTimer = setTimeout(() => {
        if (!wechatToggle.matches(':hover, :focus-visible') && !wechatCard.matches(':hover') && !wechatCard.contains(document.activeElement)) setOpen(false);
      }, 180);
    };
    wechatToggle.addEventListener('pointerenter', event => { if (event.pointerType === 'mouse') setOpen(true); });
    wechatToggle.addEventListener('focus', () => { if (wechatToggle.matches(':focus-visible')) setOpen(true); });
    wechatToggle.addEventListener('click', () => { if (!nativePopover) setOpen(!isOpen()); });
    wechatToggle.addEventListener('pointerleave', scheduleClose);
    wechatToggle.addEventListener('blur', scheduleClose);
    wechatCard.addEventListener('pointerenter', () => clearTimeout(closeTimer));
    wechatCard.addEventListener('pointerleave', scheduleClose);
    wechatCard.addEventListener('focusout', scheduleClose);
    wechatCard.addEventListener('beforetoggle', event => { if (event.newState === 'open') position(); });
    wechatCard.addEventListener('toggle', () => { wechatToggle.setAttribute('aria-expanded', String(isOpen())); if (isOpen()) position(); });
    get('wechat-close').addEventListener('click', () => setOpen(false));
    document.addEventListener('click', event => { if (!nativePopover && !wechatCard.contains(event.target) && !wechatToggle.contains(event.target)) setOpen(false); });
    document.addEventListener('keydown', event => { if (event.key === 'Escape') setOpen(false); });
    addEventListener('resize', () => { if (isOpen()) position(); });
    document.addEventListener('scroll', () => { if (isOpen()) position(); }, true);
  }
  mobile.addEventListener('change', () => {
    body.classList.remove('nav-open');
    syncNav();
  });
  navToggle.addEventListener('click', () => {
    if (mobile.matches) {
      body.classList.toggle('nav-open');
    } else {
      cookie('exp_nav', body.classList.toggle('nav-hidden') ? 'off' : 'on');
    }
    syncNav();
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && body.classList.contains('nav-open')) {
      body.classList.remove('nav-open');
      syncNav();
      navToggle.focus();
    }
  });

  const dialog = get('search');
  const query = get('query');
  const results = get('results');
  const searchStatus = get('search-status');
  let indexRequest;
  const renderResults = async () => {
    const value = query.value.trim().toLowerCase();
    results.replaceChildren();
    searchStatus.textContent = '';
    if (!value) return;

    searchStatus.textContent = '正在加载…';
    indexRequest ??= fetch(dialog.dataset.index).then(response => {
      if (!response.ok) throw new Error('Search index unavailable');
      return response.json();
    }).catch(error => {
      indexRequest = undefined;
      throw error;
    });

    try {
      const posts = await indexRequest;
      if (value !== query.value.trim().toLowerCase()) return;
      const terms = value.split(/\s+/);
      const matches = posts.filter(post => {
        const text = [post.title, ...post.categories, ...post.tags].join(' ').toLowerCase();
        return terms.every(term => text.includes(term));
      }).slice(0, 30);
      searchStatus.textContent = matches.length ? '' : '没有匹配的文章';
      results.replaceChildren(...matches.map(post => {
        const link = document.createElement('a');
        link.href = post.path;
        link.textContent = post.title;
        return link;
      }));
    } catch {
      if (value === query.value.trim().toLowerCase()) searchStatus.textContent = '搜索暂不可用，请重试。';
    }
  };

  const openSearch = () => {
    if (!dialog.open) dialog.showModal();
    query.focus();
    renderResults();
  };
  get('search-toggle').addEventListener('click', openSearch);
  query.addEventListener('input', renderResults);
  document.addEventListener('keydown', event => {
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
      event.preventDefault();
      openSearch();
    }
  });

  const imageDialog = get('image-preview');
  const previewImage = get('image-preview-content');
  const originalImage = get('image-preview-original');
  let imageTrigger;

  const imageUrl = value => {
    if (!value) return null;
    try {
      const url = new URL(value, document.baseURI);
      return ['https:', 'http:', 'data:', 'blob:'].includes(url.protocol) ? url : null;
    } catch {
      return null;
    }
  };

  const openImage = image => {
    const link = image.closest('a[href]');
    const linked = imageUrl(link?.href);
    const linkedImage = linked && /\.(?:avif|gif|jpe?g|png|svg|webp|bmp|ico)$/i.test(linked.pathname) ? linked : null;
    const url = imageUrl(image.dataset.original) || linkedImage ||
      imageUrl(image.currentSrc) || imageUrl(image.getAttribute('src'));
    if (!url || !imageDialog || imageDialog.open) return;

    imageTrigger = link || image;
    previewImage.alt = image.alt;
    previewImage.src = url.href;
    originalImage.hidden = !['https:', 'http:'].includes(url.protocol);
    originalImage.href = url.href;
    imageDialog.showModal();
    return true;
  };

  const prepareImages = () => {
    if (!imageDialog) return;
    document.querySelectorAll('.prose img').forEach(image => {
      if (image.closest('a[href], button')) return;
      image.tabIndex = 0;
      image.setAttribute('role', 'button');
      image.setAttribute('aria-label', image.alt ? '放大图片：' + image.alt : '放大图片');
    });
  };
  document.addEventListener('click', event => {
    const image = event.target.closest('.prose img');
    if (!image || event.defaultPrevented || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    if (openImage(image)) event.preventDefault();
  });
  document.addEventListener('keydown', event => {
    const image = event.target.closest('.prose img[role="button"]');
    if (!image || !['Enter', ' '].includes(event.key)) return;
    event.preventDefault();
    openImage(image);
  });
  imageDialog?.addEventListener('click', event => {
    if (event.target !== imageDialog) return;
    const box = imageDialog.getBoundingClientRect();
    if (event.clientX < box.left || event.clientX > box.right ||
        event.clientY < box.top || event.clientY > box.bottom) imageDialog.close();
  });
  imageDialog?.addEventListener('close', () => {
    previewImage.removeAttribute('src');
    originalImage.removeAttribute('href');
    imageTrigger?.focus({ preventScroll: true });
  });

  const prepareTables = () => {
    document.querySelectorAll('.prose table').forEach(table => {
      if (table.closest('.highlight, .table-scroll')) return;
      const wrapper = document.createElement('div');
      wrapper.className = 'table-scroll';
      wrapper.tabIndex = 0;
      wrapper.setAttribute('role', 'region');
      wrapper.setAttribute('aria-label', table.caption?.textContent.trim() || '文章表格，可横向滚动');
      table.before(wrapper);
      wrapper.append(table);
    });
  };

  const addCopyButtons = () => {
    document.querySelectorAll('.prose pre').forEach(pre => {
      if (pre.closest('.gutter')) return;
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'copy-code';
      button.textContent = '复制代码';
      const anchor = pre.closest('figure.highlight') || pre;
      anchor.before(button);
      button.addEventListener('click', async () => {
        const code = pre.querySelector('code') || pre;
        try {
          await navigator.clipboard.writeText(code.innerText);
          button.textContent = '已复制';
        } catch {
          button.textContent = '复制失败';
        }
      });
    });
  };

  const rewardTabs = [...document.querySelectorAll('[data-reward-method]')];
  const chooseReward = button => {
    for (const tab of rewardTabs) {
      const selected = button === tab;
      tab.setAttribute('aria-selected', String(selected));
      tab.tabIndex = selected ? 0 : -1;
      get(tab.getAttribute('aria-controls')).hidden = !selected;
    }
  };
  rewardTabs.forEach(button => {
    button.addEventListener('click', () => chooseReward(button));
    button.addEventListener('keydown', event => {
      const index = rewardTabs.indexOf(button);
      const offset = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
      const next = event.key === 'Home' ? 0 : event.key === 'End' ? rewardTabs.length - 1 :
        offset ? (index + offset + rewardTabs.length) % rewardTabs.length : -1;
      if (next < 0) return;
      event.preventDefault();
      chooseReward(rewardTabs[next]);
      rewardTabs[next].focus();
    });
  });

  const loadComments = () => {
    const comments = get('comments');
    const widget = get('comment-widget');
    if (!comments || !widget || widget.dataset.loaded) return;
    widget.dataset.loaded = 'true';
    const script = document.createElement('script');
    script.src = 'https://utteranc.es/client.js';
    script.async = true;
    script.crossOrigin = 'anonymous';
    script.setAttribute('repo', comments.dataset.repo);
    if (comments.dataset.issueNumber) script.setAttribute('issue-number', comments.dataset.issueNumber);
    else script.setAttribute('issue-term', comments.dataset.issueTerm);
    script.setAttribute('theme', 'github-dark');
    const observer = new MutationObserver(() => {
      if (!widget.querySelector('iframe')) return;
      comments.classList.add('has-comment-widget');
      observer.disconnect();
    });
    observer.observe(widget, { childList: true, subtree: true });
    script.addEventListener('error', () => {
      widget.dataset.loaded = '';
      observer.disconnect();
    }, { once: true });
    widget.append(script);
  };

  const article = get('workspace-article');
  if (article?.dataset.copyMin) {
    article.addEventListener('copy', event => {
      const selection = document.getSelection();
      const prose = get('article-body');
      if (!event.clipboardData || !prose || !selection?.rangeCount ||
          !prose.contains(selection.getRangeAt(0).commonAncestorContainer)) return;
      const text = selection.toString();
      if (text.length < Number(article.dataset.copyMin)) return;

      const { copyOrigin, copyAuthor, copyUrl, copyDescription } = article.dataset;
      const attribution = ['来源 ' + copyOrigin, '作者 ' + copyAuthor, '链接 ' + copyUrl, copyDescription]
        .filter(Boolean);
      const richText = document.createElement('div');
      richText.append(selection.getRangeAt(0).cloneContents());
      attribution.forEach(line => {
        const paragraph = document.createElement('p');
        paragraph.textContent = line;
        richText.append(paragraph);
      });
      event.clipboardData.setData('text/plain', text + '\n\n' + attribution.join('\n'));
      event.clipboardData.setData('text/html', richText.innerHTML);
      event.preventDefault();
    });
  }

  const form = get('unlock');
  if (!form) {
    prepareImages();
    prepareTables();
    addCopyButtons();
    loadComments();
    return;
  }

  const status = form.querySelector('[role=status]');
  const input = form.querySelector('input');
  const button = form.querySelector('button');
  const sevenDays = 7 * 24 * 60 * 60 * 1000;
  const base64 = value => Uint8Array.from(atob(value), character => character.charCodeAt(0));
  const payload = JSON.parse(get('workspace-sealed').textContent);
  let database;

  const openCache = () => new Promise((resolve, reject) => {
    const request = indexedDB.open('exp-workspace-access', 1);
    request.onupgradeneeded = () => request.result.createObjectStore('articles');
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
    request.onblocked = () => reject(new Error('Unlock cache is blocked'));
  });

  const readCache = async () => {
    try {
      database ??= await openCache();
      return await new Promise((resolve, reject) => {
        const request = database.transaction('articles').objectStore('articles').get(form.dataset.article);
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
      });
    } catch {
      return undefined;
    }
  };

  const writeCache = async entry => {
    try {
      database ??= await openCache();
      await new Promise((resolve, reject) => {
        const transaction = database.transaction('articles', 'readwrite');
        const store = transaction.objectStore('articles');
        transaction.oncomplete = resolve;
        transaction.onabort = () => reject(transaction.error);
        if (entry) store.put(entry, form.dataset.article);
        else store.delete(form.dataset.article);
      });
    } catch {
      // Reading is still available when storage is disabled.
    }
  };

  const unlock = async key => {
    const bytes = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: base64(payload.iv) },
      key, base64(payload.encrypted));
    const { content, headings } = JSON.parse(new TextDecoder().decode(bytes));
    const prose = document.createElement('div');
    prose.id = 'article-body';
    prose.className = 'prose';
    prose.innerHTML = content;
    form.replaceWith(prose);
    get('workspace-sealed').remove();
    if (get('outline-body')) {
      get('outline-body').innerHTML = headings;
      get('outline').hidden = false;
    }
    get('article-extras').hidden = false;
    prepareImages();
    prepareTables();
    addCopyButtons();
    loadComments();
  };

  const restore = async () => {
    const saved = await readCache();
    if (!saved) return;
    if (saved.expiresAt > Date.now()) {
      try {
        await unlock(saved.key);
        return;
      } catch {
        // A changed password invalidates the cached key.
      }
    }
    await writeCache();
  };

  if (!window.crypto?.subtle) {
    status.textContent = '请通过 HTTPS 或 localhost 打开页面后解锁。';
    button.disabled = true;
    return;
  }

  const restored = restore();
  form.addEventListener('submit', async event => {
    event.preventDefault();
    button.disabled = true;
    await restored;
    if (!form.isConnected) return;
    status.textContent = '正在验证…';
    try {
      const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(input.value));
      const material = await crypto.subtle.importKey('raw', digest, 'PBKDF2', false, ['deriveKey']);
      const key = await crypto.subtle.deriveKey({
        name: 'PBKDF2', salt: base64(payload.salt), iterations: 310000, hash: 'SHA-256'
      }, material, { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
      await unlock(key);
      await writeCache({ key, expiresAt: Date.now() + sevenDays });
    } catch {
      status.textContent = '密码错误，请重试。';
      input.select();
    } finally {
      button.disabled = false;
    }
  });
})();
