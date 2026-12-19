(() => {
  const root = document.documentElement;
  const archive = document.querySelector('.home-frame .archive');
  if (!archive || root.hasAttribute('data-not-found')) return;

  const categories = {
    '职场与商业': [1,9,14,15], '科技与工程': [2,7,11,12,13,16,21,24],
    '社会与公共': [3,8,10,19,20,22], '城市与人文': [4,17,23], '科学与文化': [5,6,18,25]
  };
  // Short scene introductions keep the full article and its audio off the index.
  const leads = {
    1: 'An executive position opens at a logistics company. Applications flood in.',
    2: 'The team is working late. Their new AI interface still struggles with the unexpected.',
    3: 'As the campaign heats up, the country debates what it means to belong.',
    4: 'Two college friends set out for Detroit. First, they need a car.',
    5: 'In a psychology lecture, a professor asks how we might see a familiar problem differently.',
    6: 'The night shift in the emergency room begins with the wail of a siren.',
    7: 'Mara traded a university post for a public technology lab. On Monday, she opens the ledger.',
    8: 'The students have a map, a list of local shops to visit, and one rule: no taxis.',
    9: 'At the regional technology fair, yesterday’s credentials no longer open the door.',
    10: 'A crime drama lands on the agenda of the city ethics committee.',
    11: 'Each row represents a request for help. No two files agree on the format.',
    12: 'A heat wave is coming. Which neighborhoods will need more cooling centers?',
    13: 'Before the rains arrive, Mara’s team must get a public warning system online.',
    14: 'Maya needs investors for a home energy service. She starts with questions, not a pitch.',
    15: 'At Monday’s editorial meeting, Lina draws the route a story takes from reporter to reader.',
    16: 'Someone broke into the city’s payment portal. How far can investigators legally go?',
    17: 'Back in Switzerland after a long flight, Maya has a lakeside town to reach.',
    18: 'At dawn, the rangers look for traps while chimpanzees forage overhead.',
    19: 'The payments keep arriving late. Nora Bell’s first task is to find out who was hurt.',
    20: 'The morning after the state dinner, one chair in the cabinet room stood empty.',
    21: 'The display says the robot is ready. At the doorway, it hesitates.',
    22: 'Passengers are waiting for a bus when a tornado warning flashes above the airport exit.',
    23: 'Maya finds the final notice under a stack of booking forms. By Friday, they could lose the hall.',
    24: 'Rain drums on the glass roof as Clara checks the figures one last time.',
    25: 'For nearly a decade, the hilltop observatory stood dark, its copper dome covered in moss.'
  };
  const index = archive.querySelector('.article-index');
  const order = archive.querySelector('.archive-order');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const acts = Array.from(index.querySelectorAll('.article-row'), row => {
    const id = row.getAttribute('href').match(/articles\/(\d+)\//)[1];
    const title = row.querySelector('strong').textContent.trim();
    const subtitle = row.querySelector('.article-topic').firstChild.textContent.trim();
    const category = Object.keys(categories).find(key => categories[key].includes(Number(id))) || '其他';
    const shot = document.createElement('button');
    shot.type = 'button';
    shot.className = 'reel-shot';
    shot.setAttribute('aria-haspopup', 'dialog');
    const image = document.createElement('img');
    image.alt = '';
    image.loading = 'lazy';
    image.decoding = 'async';
    image.src = `assets/scenes/${id}.webp`;
    image.style.setProperty('--scene-name', `scene-${id}`);
    const label = document.createElement('span');
    label.textContent = `第${Number(id)}幕`;
    const crop = document.createElement('span');
    crop.className = 'reel-crop';
    crop.append(image);
    shot.append(crop, label);
    return {id, title, subtitle, category, row, shot, image};
  });
  if (!acts.length) return;

  const tools = document.createElement('div');
  tools.className = 'reel-tools';
  tools.innerHTML = `<label class="reel-filter"><select aria-label="按主题筛选"></select></label>
    <button type="button" class="reel-random"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6h2c5 0 8 12 14 12h2m-3-3 3 3-3 3M3 18h2c2 0 3-1 5-3.5M14 9c1.6-2 3-3 5-3h2m-3-3 3 3-3 3"/></svg></button>`;
  const filter = tools.querySelector('select');
  for (const name of ['全部主题', ...new Set(acts.map(a => a.category))]) filter.add(new Option(name));
  const random = tools.querySelector('.reel-random');
  random.append('随机');
  const heading = archive.querySelector('.archive-heading');
  heading.append(tools);
  const gallery = document.createElement('div');
  gallery.className = 'reel';
  gallery.innerHTML = `<div class="reel-mast"><div lang="en">Reading</div>
      <span class="reel-caption">
        <span class="reel-range"><i></i>幕</span>
        <span class="reel-topic" hidden></span>
        <a class="reel-resume"><span></span><i></i></a>
      </span></div>
    <div class="reel-stack"></div>`;
  const stack = gallery.querySelector('.reel-stack');
  const mast = gallery.querySelector('.reel-mast');
  index.before(gallery);
  const resume = mast.querySelector('.reel-resume');
  const rangeLabel = mast.querySelector('.reel-range');
  const topic = mast.querySelector('.reel-topic');
  rangeLabel.querySelector('i').textContent = `${acts[0].id}～${acts.at(-1).id}`;

  // A modal always paints above sticky headers, regardless of z-index.
  // Keep the moving photographs in the same stacking context as the strips.
  const bounds = document.createElement('div');
  bounds.className = 'reel-bounds';
  bounds.setAttribute('aria-hidden', 'true');
  gallery.append(bounds);
  const stage = document.createElement('dialog');
  stage.className = 'reel-stage';
  stage.setAttribute('aria-label', '文章预览');
  stage.innerHTML = `<button type="button" class="reel-back">返回目录</button>
    <button type="button" class="reel-turn" data-step="-1" aria-label="上一幕"></button>
    <button type="button" class="reel-turn" data-step="1" aria-label="下一幕"></button>
    <div class="reel-copy" aria-live="polite"></div>`;
  document.body.append(stage);
  const copy = stage.querySelector('.reel-copy');
  const [prev, next] = stage.querySelectorAll('.reel-turn');
  for (const button of [prev, next]) {
    button.innerHTML = `<svg viewBox="0 0 36 16" aria-hidden="true"><path d="M2 13 18 3 34 13"/></svg>`;
    button.onclick = () => turn(Number(button.dataset.step));
  }
  let mode = 'desc', list, current, lastRandom, opener;
  let phase = 'index', generation = 0, frame = 0;
  // Read all geometry first. Only visible apertures need an exposure update.
  function expose() {
    frame = 0;
    const rects = list.map(a => a.shot.getBoundingClientRect());
    const box = bounds.getBoundingClientRect();
    updateStrips(rects, box);
    if (stage.open) list.forEach((a,i) => expandedFrame(a, i, rects[i], box));
  }
  function updateStrips(rects, box) {
    // Match the fixed film's actual aspect ratio, including the scrollbar gutter.
    const height = box.height * rects[0].width / box.width;
    const filmHeight = 2 * box.height;
    const parallax = innerWidth >= 1024 ? 2.2 : 1.4;
    stack.style.setProperty('--photo-height', `${height}px`);
    rects.forEach((r,i) => {
      const a = list[i];
      const near = r.bottom >= -height && r.top <= innerHeight + height;
      a.image.classList.toggle('near-grid', near);
      if (!near) return;
      const distance = (r.top + r.height / 2) / filmHeight - .5;
      const limit = Math.max(0, (height - r.height) / 2);
      const shift = reduced.matches ? 0 : Math.max(-limit, Math.min(limit, -distance * r.height * parallax));
      a.top = limit - shift;
      a.bottom = limit + shift;
      a.image.style.setProperty('--strip-top', `${a.top}px`);
      a.image.style.setProperty('--strip-bottom', `${a.bottom}px`);
      a.exposure = Math.max(.46,.94 - Math.abs(distance) * 1.3);
      a.image.style.setProperty('--exposure', a.exposure);
    });
  }
  function scheduleExposure() {
    if (!frame) frame = requestAnimationFrame(expose);
  }
  window.addEventListener('scroll', scheduleExposure, {passive:true});
  window.addEventListener('resize', scheduleExposure);
  reduced.addEventListener('change', scheduleExposure);
  try { mode = sessionStorage.getItem('context-archive-order') === 'asc' ? 'asc' : 'desc'; } catch {}

  function progress() {
    const last = list.find(a => a.row.classList.contains('is-last-read'));
    const target = last || (mode === 'desc' ? list[0] : list.at(-1));
    const continuation = document.querySelector('.continue-reading');
    const savedUrl = continuation && !continuation.hidden ? continuation.href : null;
    resume.href = (last && savedUrl) || target.row.href;
    const action = last ? '继续阅读' : '阅读最新';
    const number = target.id;
    resume.querySelector('span').textContent = action;
    resume.querySelector('i').textContent = number;
    resume.setAttribute('aria-label', `${action}，第${Number(number)}幕`);
    for (const a of acts) {
      const part = a.row.querySelector('.article-progress-tag')?.textContent;
      a.shot.classList.toggle('visited', !!part);
      a.shot.setAttribute('aria-label', [a.shot.lastChild.textContent, a.title, part].filter(Boolean).join(' · '));
    }
  }
  // services.js updates the continuation link just after dispatching this event.
  window.addEventListener('ce:archive-progress', () => queueMicrotask(progress));
  function arrange() {
    filter.parentElement.classList.toggle('is-filtered', filter.selectedIndex > 0);
    list = acts.filter(a => !filter.selectedIndex || a.category === filter.value);
    if (mode === 'desc') list.reverse();
    stack.replaceChildren(...list.map(a => a.shot));
    for (const b of order.children) b.setAttribute('aria-pressed', b.dataset.order === mode);
    archive.querySelector('.article-meta').textContent = `${list.length} 篇`;
    rangeLabel.hidden = filter.selectedIndex > 0;
    topic.hidden = !filter.selectedIndex;
    topic.textContent = `${filter.value} · ${list.length} 篇`;
    random.disabled = list.length < 2;
    progress();
    scheduleExposure();
    revealDirectory();
  }
  function revealDirectory() {
    for (const [i, item] of list.slice(0,8).entries()) {
      item.image.loading = 'eager';
      const target = item.shot.firstChild;
      stop(target);
      if (reduced.matches) continue;
      const frames = [{clipPath:'inset(48% 0)'},{clipPath:'inset(0)'}];
      target.animate(frames, {duration:590,delay:i*32,
        fill:'backwards',easing:'cubic-bezier(.22,1,.36,1)'});
    }
  }
  filter.onchange = arrange;
  order.onclick = event => {
    const value = event.target.closest('button')?.dataset.order;
    if (!value || value === mode) return;
    mode = value;
    try { sessionStorage.setItem('context-archive-order', mode); } catch {}
    arrange();
  };
  random.onclick = () => {
    const choices = list.filter(a => a !== lastRandom);
    lastRandom = choices[Math.floor(Math.random() * choices.length)];
    lastRandom.shot.scrollIntoView({block: 'center', behavior: 'instant'});
    open(lastRandom);
  };
  for (const a of acts) a.shot.onclick = () => open(a);
  stack.onkeydown = event => {
    const i = list.findIndex(a => a.shot === event.target);
    const target = {Home:0, End:list.length - 1, ArrowLeft:i - 1, ArrowRight:i + 1,
      ArrowUp:i - 1, ArrowDown:i + 1}[event.key];
    if (i < 0 || target == null) return;
    event.preventDefault();
    list[(target + list.length) % list.length].shot.focus();
  };

  const ease = 'cubic-bezier(.16,1,.3,1)';
  function animate(el, frames, duration = 900, delay = 0) {
    if (reduced.matches) return;
    return el.animate(frames, {duration, delay, easing: ease, fill: 'both'}).finished.catch(() => {});
  }
  function roll(el, from, to, duration, delay) {
    return animate(el, [from, to].map(y => ({transform:`translateY(${y}%)`})), duration, delay);
  }
  function story(a, direction = 0) {
    const article = document.createElement('article');
    article.innerHTML = `<h2 lang="en"></h2><p></p><p class="reel-lead" lang="en"></p><div><a>阅读文章</a><a>本幕词汇表</a></div>`;
    article.querySelector('h2').textContent = a.title;
    article.querySelector('.reel-lead').textContent = leads[Number(a.id)] || '';
    const part = a.row.querySelector('.article-progress-tag')?.textContent;
    article.querySelector('p').textContent = [`第${Number(a.id)}幕`, a.subtitle, part].filter(Boolean).join(' · ');
    const [read, words] = article.querySelectorAll('a');
    read.className = 'ink-action';
    words.className = 'ink-link';
    read.href = a.row.href;
    words.href = `vocabulary/index.html?a=${a.id}`;
    copy.append(article);
    // Measure real line breaks in the current typeface, including long titles.
    const title = article.querySelector('h2');
    const lines = new Map();
    const range = document.createRange();
    for (const match of a.title.matchAll(/\S+/g)) {
      range.setStart(title.firstChild, match.index);
      range.setEnd(title.firstChild, match.index + match[0].length);
      const y = range.getBoundingClientRect().top;
      if (!lines.has(y)) lines.set(y, []);
      lines.get(y).push(match[0]);
    }
    title.replaceChildren();
    let delay = direction ? 110 : 70;
    for (const words of lines.values()) {
      const line = document.createElement('span');
      line.className = 'reel-mask';
      const text = document.createElement('span');
      text.textContent = words.join(' ') + ' ';
      line.append(text);
      title.append(line);
      roll(text, direction ? direction * 108 : 108, 0, 690, delay);
      delay += 45;
    }
    for (const child of [...article.children].slice(1)) {
      const mask = document.createElement('div');
      mask.className = 'reel-mask';
      child.replaceWith(mask);
      mask.append(child);
      roll(child, direction ? direction * 104 : 104, 0, 630, delay);
      delay += 45;
    }
  }
  function controls() {
    const focused = document.activeElement;
    prev.disabled = current === 0;
    next.disabled = current === list.length - 1;
    if (stage.open && focused.disabled) {
      const target = root.dataset.input === 'keyboard' ? stage.querySelector('.reel-back') : stage;
      target.focus({preventScroll:true});
    }
  }
  // Each photo keeps its grid-sized object-fit box throughout the animation.
  // Only its transform and aperture change, so there is no final resampling step.
  function snapshot(el) {
    const style = getComputedStyle(el);
    return {transform:style.transform, opacity:style.opacity};
  }
  // Animate lengths, not clip-path itself. Chrome can drop an animated clip
  // for one compositor frame at the end of a return.
  function aperture(top = 0, bottom = 0) {
    return {'--reel-top':top + 'px', '--reel-bottom':bottom + 'px'};
  }
  function filmFrame(image) {
    const style = getComputedStyle(image);
    return {...snapshot(image), '--reel-top':style.getPropertyValue('--reel-top'),
      '--reel-bottom':style.getPropertyValue('--reel-bottom')};
  }
  function stop(el) {
    el.getAnimations().forEach(animation => animation.cancel());
  }
  function expandedFrame(item, i, r, box) {
    const d = i - current;
    const transform = `translate3d(${box.left-r.left}px,${box.top-r.top+d*box.height*1.04}px,0) scale(${box.width/r.width})`;
    item.image.style.setProperty('--expanded', transform);
    item.image.classList.toggle('selected', !d);
    return {transform, ...aperture(), opacity:d ? .48 : innerWidth < 1024 ? .45 : 1};
  }
  async function morph(opening) {
    const rects = list.map(a => a.shot.getBoundingClientRect());
    const box = bounds.getBoundingClientRect();
    if (!opening) updateStrips(rects, box);
    const frames = opening ? null : list.map(a => filmFrame(a.image));
    const promises = list.map((item,i) => {
      const {image, top = 0, bottom = 0} = item;
      stop(image);
      const compact = {
        transform:`translate3d(0,${-top}px,0) scale(1)`,
        ...aperture(top, bottom), opacity:opening ? item.startOpacity : item.exposure ?? .5
      };
      const full = expandedFrame(item, i, rects[i], box);
      return animate(image, opening ? [compact, full] : [frames[i], compact], opening ? 950 : 720);
    });
    for (const b of [prev, next, stage.querySelector('.reel-back')]) {
      const hidden = {opacity:0,transform:`translateY(${b===prev?65:b===next?-65:12}px)`};
      const start = snapshot(b);
      stop(b);
      promises.push(animate(b, opening ? [hidden,{opacity:1,transform:'none'}] : [start, hidden],
        opening ? 570 : 180, opening ? 170 : 0));
    }
    await Promise.all(promises);
  }
  async function open(a) {
    if (phase !== 'index') return;
    phase = 'opening';
    const token = ++generation;
    opener = a.shot;
    if (frame) cancelAnimationFrame(frame);
    expose();
    for (const item of list) {
      stop(item.shot.firstChild);
      item.startOpacity = getComputedStyle(item.image).opacity;
    }
    current = list.indexOf(a);
    stack.classList.add('reel-film');
    controls();
    root.classList.add('reel-open');
    stage.showModal();
    if (root.dataset.input !== 'keyboard') stage.focus({preventScroll:true});
    story(a);
    await morph(true);
    if (token === generation) settle();
  }
  function settle() {
    phase = 'preview';
    for (const item of list) stop(item.image);
  }
  function dismissLines(article, direction, duration) {
    return [...article.querySelectorAll('.reel-mask > *')].map(el => {
      const start = snapshot(el);
      // A delayed line still below its mask must not fly through it on interruption.
      const offset = new DOMMatrixReadOnly(start.transform === 'none' ? undefined : start.transform).m42;
      const side = Math.abs(offset) >= el.offsetHeight * .5 ? Math.sign(offset) : direction;
      stop(el);
      return animate(el, [start, {transform:`translateY(${side * 108}%)`}], duration);
    });
  }
  async function turn(direction) {
    if (phase === 'closing' || !stage.open || !list[current + direction]) return;
    const token = ++generation;
    phase = 'turning';
    current += direction;
    controls();
    const old = copy.lastChild;

    old.inert = true;
    const out = dismissLines(old, -direction, 240);
    Promise.all(out).then(() => old.remove());
    story(list[current], direction);
    const frames = list.map(a => filmFrame(a.image));
    const rects = list.map(a => a.shot.getBoundingClientRect());
    const box = bounds.getBoundingClientRect();
    await Promise.all(list.map((item,i) => {
      stop(item.image);
      return animate(item.image, [frames[i], expandedFrame(item, i, rects[i], box)], 880);
    }));
    if (token === generation) settle();
  }
  async function close() {
    if (!stage.open || phase === 'closing') return;
    phase = 'closing';
    ++generation;
    copy.inert = true;
    dismissLines(copy.lastChild, -1, 410);
    root.classList.add('reel-return');
    await morph(false);
    stage.close();
    stage.getAnimations({subtree:true}).forEach(animation => animation.cancel());
    for (const item of list) {
      stop(item.image);
      item.image.classList.remove('selected');
    }
    stack.classList.remove('reel-film');
    copy.replaceChildren();
    copy.inert = false;
    // Establish the returned exposure before :hover / :focus-visible can brighten it.
    stack.getBoundingClientRect();
    root.classList.remove('reel-open','reel-return');
    opener.focus({preventScroll:true});
    phase = 'index';
    scheduleExposure();
  }
  stage.querySelector('.reel-back').onclick = close;
  stage.oncancel = event => { event.preventDefault(); close(); };
  stage.onkeydown = event => {
    if (!['ArrowDown','ArrowRight','ArrowUp','ArrowLeft'].includes(event.key)) return;
    event.preventDefault();
    turn(['ArrowDown','ArrowRight'].includes(event.key) ? 1 : -1);
  };
  stage.addEventListener('wheel', event => {
    if (!event.ctrlKey && event.deltaY) close();
  }, {passive:true});
  let touchY;
  stage.addEventListener('touchstart', e => { touchY = e.touches[0].clientY; }, {passive:true});
  stage.addEventListener('touchmove', e => {
    if (e.touches.length === 1 && Math.abs(touchY - e.touches[0].clientY) > 24) close();
  }, {passive:true});
  index.hidden = true;
  archive.classList.add('has-reel');
  arrange();
})();
