(() => {
  'use strict';

  const stage = document.querySelector('.tag-barrage');
  if (!stage) return;
  const entries = [...stage.querySelectorAll('a')].map(link => ({
    name: link.textContent, href: link.getAttribute('href'),
    title: link.title, weight: Number(link.dataset.weight) || 0
  }));
  const toggle = document.getElementById('tag-motion-toggle');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  if (!entries.length || !toggle) return;

  let bag = [];
  let lanes = [];
  let width = 0;
  let height = 0;
  let pausedAt = 0;
  let manualPause = false;

  const nextTag = () => {
    if (!bag.length) {
      bag = [...entries];
      for (let index = bag.length - 1; index > 0; index--) {
        const random = Math.floor(Math.random() * (index + 1));
        [bag[index], bag[random]] = [bag[random], bag[index]];
      }
    }
    return bag.pop();
  };
  const syncPause = () => {
    const paused = manualPause || document.hidden || stage.contains(document.activeElement);
    const now = performance.now();
    if (paused && !pausedAt) pausedAt = now;
    if (!paused && pausedAt) {
      lanes.forEach(lane => lane.nextAt += now - pausedAt);
      pausedAt = 0;
    }
    stage.classList.toggle('is-paused', paused);
    toggle.textContent = manualPause ? '继续' : '暂停';
    toggle.setAttribute('aria-pressed', String(manualPause));
  };
  const spawn = (lane, x) => {
    const tag = nextTag();
    const link = document.createElement('a');
    link.className = 'barrage-word';
    link.href = tag.href;
    link.title = tag.title;
    link.textContent = tag.name;
    link.style.fontSize = (lane.minFont + tag.weight * lane.fontRange) + 'px';
    link.style.color = ['#8bbbe5', '#b8d6ea', '#9cacbd'][Math.floor(Math.random() * 3)];
    lane.element.append(link);
    const length = link.getBoundingClientRect().width;
    link.style.setProperty('--tag-start', x + 'px');
    link.style.setProperty('--tag-end', -length - 4 + 'px');
    link.style.animationDuration = ((x + length + 4) / lane.speed) + 's';
    link.addEventListener('animationend', () => link.remove(), { once: true });
    return length;
  };
  const layout = () => {
    const currentWidth = Math.round(stage.clientWidth);
    const currentHeight = Math.round(stage.clientHeight);
    if (width === currentWidth && height === currentHeight) return;
    width = currentWidth;
    height = currentHeight;
    if (!width || !height) return;
    stage.replaceChildren();
    const compact = width < 500;
    const rowHeight = compact ? 46 : 58;
    const count = Math.max(1, Math.floor(height / rowHeight));
    const now = pausedAt || performance.now();
    lanes = Array.from({ length: count }, (_, index) => {
      const element = document.createElement('div');
      element.className = 'barrage-lane';
      element.style.top = (index * height / count) + 'px';
      element.style.height = height / count + 'px';
      stage.append(element);
      const lane = {
        element, speed: (compact ? 26 : 36) + Math.random() * 12,
        minFont: compact ? 14 : 16, fontRange: compact ? 15 : 20, nextAt: now
      };
      let x = -Math.random() * 45;
      while (x < width) {
        const length = spawn(lane, x);
        x += length + 30 + Math.random() * 46;
      }
      lane.nextAt = now + Math.max(0, x - width) / lane.speed * 1000;
      return lane;
    });
  };

  stage.classList.add('is-ready');
  toggle.hidden = false;
  const observer = new ResizeObserver(layout);
  observer.observe(stage);
  layout();

  setInterval(() => {
    if (pausedAt || !stage.isConnected) return;
    const now = performance.now();
    lanes.forEach(lane => {
      if (now < lane.nextAt) return;
      const length = spawn(lane, width);
      lane.nextAt = now + (length + 30 + Math.random() * 46) / lane.speed * 1000;
    });
  }, 150);
  toggle.addEventListener('click', () => {
    manualPause = !manualPause;
    syncPause();
  });
  stage.addEventListener('focusin', syncPause);
  stage.addEventListener('focusout', () => queueMicrotask(syncPause));
  document.addEventListener('visibilitychange', syncPause);
  const applyMotionPreference = () => {
    manualPause = reducedMotion.matches;
    syncPause();
  };
  reducedMotion.addEventListener('change', applyMotionPreference);
  applyMotionPreference();
})();
