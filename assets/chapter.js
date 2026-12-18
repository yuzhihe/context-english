// pagereveal can precede app.js. Only hold a shared photo while its original
// image decodes; ordinary navigations and the rest of the page remain native.
addEventListener('pagereveal', event => {
  const transition = event.viewTransition;
  const plate = document.querySelector('.article-plate');
  if (!transition || !plate || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const root = document.documentElement;
  const group = `::view-transition-group(${plate.style.getPropertyValue('--scene-name')})`;
  root.classList.add('photo-wait');
  const timeout = setTimeout(() => transition.skipTransition(), 650);
  const release = () => {
    clearTimeout(timeout);
    root.classList.remove('photo-wait');
  };
  transition.finished.then(() => {
    release();
    root.classList.remove('photo-decoded');
    root.style.removeProperty('--chapter-photo');
  });
  transition.ready.then(async () => {
    if (!document.getAnimations().some(a => a.effect?.pseudoElement === group)) {
      release();
      return;
    }
    await plate.decode();
    if (!root.classList.contains('photo-wait')) return;
    root.style.setProperty('--chapter-photo', `url("${plate.src}")`);
    root.classList.add('photo-decoded');
    release();
  }).catch(() => transition.skipTransition());
});
