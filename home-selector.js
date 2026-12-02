(() => {
  const archive = document.querySelector('.home-frame .archive');
  if (!archive || document.documentElement.hasAttribute('data-not-found')) return;
  const categories = {
    '职场与商业': [1,9,14,15], '科技与工程': [2,7,11,12,13,16,21,24],
    '社会与公共': [3,8,10,19,20,22], '城市与人文': [4,17,23], '科学与文化': [5,6,18,25]
  };
  const acts = Array.from(archive.querySelectorAll('.article-row'), row => {
    const href = row.getAttribute('href');
    const id = href.match(/articles\/(\d+)\//)[1];
    const number = Number(id);
    const topic = row.querySelector('.article-topic').cloneNode(true);
    const badge = topic.querySelector('.article-new');
    badge?.remove();
    return {row, href, id, number, title: row.querySelector('strong').textContent.trim(),
      category: Object.keys(categories).find(name => categories[name].includes(number)) || '其他',
      subtitle: topic.textContent.trim(), latest: !!badge};
  }).sort((a,b) => a.number - b.number);
  if (!acts.length) return;
  const panel = document.createElement('div');
  panel.className = 'hs-panel';
  panel.innerHTML = `
    <div class="hs-filters" role="group" aria-label="按主题筛选"></div>
    <div class="hs-stage">
      <div class="hs-copy">
        <div aria-live="polite" aria-atomic="true"><p class="hs-meta"></p><h3 lang="en"></h3><p class="hs-subtitle"></p></div>
        <div class="hs-actions"><a class="hs-open">进入</a><a class="hs-vocab">本幕词汇表</a></div>
      </div>
      <div class="hs-book" aria-hidden="true" lang="en">
        <div class="hs-cover"><small></small><strong></strong><span>Context English</span></div>
      </div>
    </div>
    <div class="hs-bar"><button type="button" class="hs-shuffle">随机</button>
      <button type="button" data-step="-1" aria-label="向左选幕" title="向左选幕">‹</button>
      <button type="button" data-step="1" aria-label="向右选幕" title="向右选幕">›</button></div>
    <div class="hs-shelf" role="group" aria-label="书脊书架"></div><div class="hs-shelf-ledge" aria-hidden="true"></div>`;
  const $ = selector => panel.querySelector(selector);
  const shelf = $('.hs-shelf'), book = $('.hs-book');
  const oldOrder = archive.querySelector('.archive-order');
  const order = oldOrder.cloneNode(true);
  oldOrder.replaceWith(order);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const easing = 'cubic-bezier(.22, 1, .36, 1)';
  let mode = 'asc', filter = '全部', chosen = false;
  try { if (sessionStorage.getItem('context-archive-order') === 'desc') mode = 'desc'; } catch {}
  function visibleActs() {
    const list = acts.filter(act => filter === '全部' || act.category === filter);
    return mode === 'asc' ? list : list.reverse();
  }
  function defaultAct() {
    return acts.find(act => act.row.classList.contains('is-last-read')) || acts.at(-1);
  }
  let active = defaultAct();
  for (const act of acts) {
    const spine = document.createElement('button');
    spine.type = 'button';
    spine.className = 'hs-spine';
    spine.innerHTML = '<b></b><span lang="en"></span><i aria-hidden="true"></i>';
    spine.firstChild.textContent = act.number;
    spine.querySelector('span').textContent = act.title;
    spine.style.setProperty('--height', (160 + act.number * 17 % 39) + 'px');
    spine.style.setProperty('--cloth', `var(--cloth-${act.number % 6})`);
    spine.onclick = () => active === act ? location.assign(act.href) : select(act);
    act.spine = spine;
  }
  function render(animate = false) {
    const part = active.row.querySelector('.article-progress-tag')?.textContent;
    $('.hs-meta').textContent = [`第${active.number}幕`, active.category, part || (active.latest && '最新')].filter(Boolean).join(' · ');
    $('.hs-copy h3').textContent = active.title;
    $('.hs-subtitle').textContent = active.subtitle;
    $('.hs-open').href = active.href;
    $('.hs-vocab').href = 'vocabulary/index.html?a=' + active.id;
    book.style.setProperty('--cloth', active.spine.style.getPropertyValue('--cloth'));
    book.querySelector('small').textContent = 'ACT ' + active.number;
    book.querySelector('strong').textContent = active.title;
    if (animate && !reduced.matches && book.offsetWidth) {
      book.getAnimations().forEach(a => a.cancel());
      book.animate([{opacity: .25, transform: 'translate(5px, 6px) rotate(1deg)'}, {opacity: 1, transform: 'none'}], {duration: 220, easing});
    }
    for (const act of acts) {
      const progress = act.row.querySelector('.article-progress-tag')?.textContent;
      act.spine.title = [`第${act.number}幕`, act.title, progress].filter(Boolean).join(' · ');
      act.spine.setAttribute('aria-label', act.spine.title);
      act.spine.setAttribute('aria-pressed', act === active);
      act.spine.classList.toggle('visited', act.row.classList.contains('is-visited'));
      act.spine.classList.toggle('last', act.row.classList.contains('is-last-read'));
    }
  }
  function align(smooth, start = false) {
    const left = start ? 0 : active.spine.offsetLeft + (active.spine.offsetWidth - shelf.clientWidth) / 2;
    shelf.scrollTo({left, behavior: smooth && !reduced.matches ? 'smooth' : 'instant'});
  }
  function select(act) {
    chosen = true;
    active = act;
    render(true);
    align(true);
  }
  function arrange(reason) {
    const list = visibleActs();
    const animate = reason !== 'initial' && !reduced.matches;
    const before = new Map();
    if (animate) for (const spine of shelf.children) before.set(spine, spine.getBoundingClientRect().left);
    for (const spine of shelf.children) spine.getAnimations().filter(a => a.id === 'shelf-flip').forEach(a => a.cancel());
    shelf.replaceChildren(...list.map(act => act.spine));
    const previous = active;
    if (reason === 'order' || !list.includes(active)) active = list[0];
    render(previous !== active);
    if (animate) {
      const after = list.map(({spine}) => spine.getBoundingClientRect().left);
      list.forEach(({spine}, i) => {
        const dx = before.get(spine) - after[i];
        const frames = Number.isFinite(dx)
          ? [{transform: `translateX(${dx}px)`}, {transform: 'translateX(0)'}]
          : [{opacity: 0}, {opacity: 1}];
        spine.animate(frames, {id: 'shelf-flip', composite: Number.isFinite(dx) ? 'add' : 'replace', duration: 360, easing});
      });
    }
    for (const button of order.children) button.setAttribute('aria-pressed', button.dataset.order === mode);
    for (const button of $('.hs-filters').children) button.setAttribute('aria-pressed', button.textContent === filter);
    const description = filter === '全部' ? (mode === 'asc' ? '按幕排列' : '最新优先') : filter;
    archive.querySelector('.archive-heading .article-meta').textContent = `${list.length} 篇 · ${description}`;
    $('.hs-shuffle').disabled = list.length < 2;
    align(animate, reason === 'order');
  }
  for (const name of ['全部', ...new Set(acts.map(act => act.category))]) {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = name;
    $('.hs-filters').append(button);
    button.onclick = () => {
      if (filter === name) return;
      chosen = true;
      filter = name;
      arrange('filter');
    };
  }
  order.onclick = event => {
    const next = event.target.closest('button')?.dataset.order;
    if (!next || next === mode) return;
    chosen = true;
    mode = next;
    try { sessionStorage.setItem('context-archive-order', mode); } catch {}
    arrange('order');
  };
  $('.hs-shuffle').onclick = () => {
    const others = visibleActs().filter(act => act !== active);
    if (others.length) select(others[Math.floor(Math.random() * others.length)]);
  };
  function step(delta, from = active) {
    const list = visibleActs();
    select(list[(list.indexOf(from) + delta + list.length) % list.length]);
  }
  shelf.onkeydown = event => {
    const from = acts.find(act => act.spine === event.target);
    if (!from) return;
    if (event.key === 'ArrowLeft') step(-1, from);
    else if (event.key === 'ArrowRight') step(1, from);
    else if (event.key === 'Home') select(visibleActs()[0]);
    else if (event.key === 'End') select(visibleActs().at(-1));
    else return;
    event.preventDefault();
    active.spine.focus({preventScroll: true});
  };
  for (const button of panel.querySelectorAll('[data-step]')) {
    const delta = Number(button.dataset.step);
    let timer, pointer = null;
    function stop(event) {
      if (event.pointerId != null && event.pointerId !== pointer) return;
      clearTimeout(timer);
      pointer = null;
    }
    button.onpointerdown = event => {
      if (!event.isPrimary || event.button !== 0 || pointer !== null) return;
      pointer = event.pointerId;
      step(delta);
      let repeats = 0;
      function repeat() {
        step(delta);
        timer = setTimeout(repeat, ++repeats >= 5 ? 75 : 110);
      }
      timer = setTimeout(repeat, 300);
    };
    button.onpointerleave = button.onpointercancel = button.onlostpointercapture = stop;
    // Touch implicitly captures the pointer, even when it travels outside the button.
    button.onpointermove = event => {
      if (event.pointerId !== pointer) return;
      const r = button.getBoundingClientRect();
      if (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom) stop(event);
    };
    window.addEventListener('pointerup', stop, true);
    window.addEventListener('blur', stop);
    button.onclick = event => { if (event.detail === 0) step(delta); };
  }
  window.addEventListener('ce:archive-progress', () => {
    if (!chosen) active = defaultAct();
    render();
    if (!chosen) align(false);
  });
  archive.insertBefore(panel, archive.querySelector('.article-index'));
  archive.classList.add('has-selector');
  arrange('initial');
  let width = shelf.clientWidth;
  new ResizeObserver(() => {
    if (width !== shelf.clientWidth) align(false);
    width = shelf.clientWidth;
  }).observe(shelf);
})();
