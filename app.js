const root = document.documentElement;
const themeButtons = [...document.querySelectorAll(".theme-toggle")];
const themeButton = document.querySelector(".header-end:not(:has(.settings-open)) .theme-btn");
const modeButton = document.querySelector(".reading-mode");
const fontSizeButtons = [...document.querySelectorAll("[data-reading-size]")];
const siteHeader = document.querySelector(".site-header");
const progress = document.querySelector(".reading-progress span");
const libraryDialog = document.querySelector(".library-dialog");
const settingsDialog = document.querySelector(".settings-dialog");
const mobileTocButton = document.querySelector(".mobile-toc-open");
const mobileTocDialog = document.querySelector(".mobile-toc-dialog");
const wordPopover = document.querySelector(".word-popover");
// Shared 24-unit drawings for the reader, wordbook, index and account.
const studyIcons = {
  sound: '<path d="M11 5 6 9H3v6h3l5 4Z M15 9a4.5 4.5 0 0 1 0 6 M18 6a8.5 8.5 0 0 1 0 12"/>',
  bookmark: '<path d="M6 4h12v16l-6-4-6 4Z"/>',
  expand: '<path d="m6 9 6 6 6-6"/>'
};
for (const icon of document.querySelectorAll(".account-fav-link svg,.popover-fav svg")) {
  icon.innerHTML = studyIcons.bookmark;
}
if (wordPopover) wordPopover.querySelector(".popover-speak svg").innerHTML = studyIcons.sound;

// Keep header geometry stable as the reader collapses to a chapter locator.
const capsuleArticle = document.querySelector('.article[data-article]');
if (siteHeader && document.querySelector('.home-frame, .article-frame')) {
  siteHeader.classList.add('capsule-header');
  const pill = document.createElement('div');
  pill.className = 'header-pill';
  const identity = document.createElement('div');
  identity.className = 'header-identity';
  const brand = siteHeader.querySelector('.site-name');
  for (const name of document.querySelectorAll('.site-header .site-name, .site-footer .site-name')) {
    name.querySelector('span').innerHTML = 'Context <em>English</em>';
  }
  const menuButton = siteHeader.querySelector('.library-open');
  menuButton.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 8h18M3 16h13"/></svg>';
  const menuLabel = document.createElement('span');
  menuLabel.className = 'library-label';
  menuLabel.textContent = '阅读库';
  menuButton.prepend(menuLabel);
  identity.append(brand);
  if (capsuleArticle) {
    const context = document.createElement('a');
    context.className = 'header-reading-context';
    const act = capsuleArticle.querySelector('.article-act');
    const number = capsuleArticle.dataset.article.padStart(2, '0');
    const title = capsuleArticle.querySelector('.article-cn-title').textContent;
    const label = act.textContent;
    act.innerHTML = '<span class="act-numeral" aria-hidden="true"></span><span class="sr-only"></span>';
    act.firstElementChild.textContent = number;
    act.lastElementChild.textContent = label;
    context.innerHTML = '<span class="header-act"></span><span class="header-title"></span><span class="header-part"></span>';
    context.querySelector('.header-act').textContent = number;
    context.querySelector('.header-title').textContent = title;
    context.dataset.actLabel = label;
    context.tabIndex = -1;
    identity.append(context);
  }
  pill.append(identity);
  if (capsuleArticle) {
    // Keep the same focus targets when switching between desktop edges and mobile tools.
    const tools = siteHeader.querySelector('.header-end');
    tools.prepend(menuButton);
    const assistant = document.querySelector('.assistant-open:not(.dock-ai)');
    if (assistant) {
      assistant.querySelector('span').innerHTML = '<bdi>AI</bdi> 助手';
      tools.append(assistant);
    }
  } else {
    // Keep the fixed desktop control outside the translating wordmark.
    const desktop = matchMedia('(min-width:1024px)');
    const placeLibrary = () => {
      if (desktop.matches) siteHeader.insertBefore(menuButton, siteHeader.querySelector('.header-end'));
      else siteHeader.querySelector('.header-end').prepend(menuButton);
    };
    placeLibrary();
    desktop.addEventListener('change', placeLibrary);
  }
  siteHeader.prepend(pill);
  let headerViewport = 0;
  const sizeHeader = () => {
    const width = document.body.clientWidth;
    if (width === headerViewport) return;
    headerViewport = width;
    siteHeader.style.setProperty('--header-viewport', `${width}px`);
  };
  sizeHeader();
  window.addEventListener('resize', sizeHeader);
  new ResizeObserver(sizeHeader).observe(document.body);
}
if (settingsDialog) {
  siteHeader?.querySelector('.theme-btn')?.remove();
  const toggle = settingsDialog.querySelector('.theme-toggle');
  if (toggle) {
    const label = toggle.closest('.setting-row')?.querySelector('.setting-label');
    if (label) label.textContent = '主题';
    const segments = document.createElement('div');
    segments.className = 'theme-segments';
    segments.setAttribute('role', 'group'); segments.setAttribute('aria-label', '主题');
    segments.innerHTML =
      '<button type="button" data-theme-choice="light" aria-label="浅色主题" title="浅色"><svg class="theme-seg-icon" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4.2"/><path d="M12 2.5v2.2M12 19.3v2.2M4.7 4.7l1.6 1.6M17.7 17.7l1.6 1.6M2.5 12h2.2M19.3 12h2.2M4.7 19.3l1.6-1.6M17.7 6.3l1.6-1.6"/></svg></button>' +
      '<button type="button" data-theme-choice="dark" aria-label="深色主题" title="深色"><svg class="theme-seg-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M20.3 14.6A8.6 8.6 0 0 1 9.4 3.7a8.6 8.6 0 1 0 10.9 10.9Z"/></svg></button>' +
      '<button type="button" data-theme-choice="system" aria-label="跟随系统" title="跟随系统">系统</button>';
    toggle.hidden = true;
    toggle.after(segments);
  }
}

// Track the input modality so focus rings only follow keyboard use, including focus
// that is restored programmatically after a pointer-driven close.
document.addEventListener("pointerdown", () => { root.dataset.input = "pointer"; }, true);
document.addEventListener("keydown", (event) => {
  if (!event.metaKey && !event.ctrlKey && !event.altKey) root.dataset.input = "keyboard";
}, true);

const sentenceFilter = document.querySelector("#sentence-filter");
if (sentenceFilter) {
  const entries = [...document.querySelectorAll(".sentence-entry")];
  const searchable = entries.map(entry => entry.textContent.normalize("NFKC").toLocaleLowerCase());
  const count = document.querySelector("#sentence-count");
  const empty = document.querySelector("#sentence-empty");
  const translation = document.querySelector("#sentence-translation");
  translation.addEventListener("click", () => {
    const visible = translation.getAttribute("aria-checked") !== "true";
    translation.setAttribute("aria-checked", String(visible));
    document.querySelector("#sentence-list").classList.toggle("english-only", !visible);
  });
  const filterSentences = () => {
    const query = sentenceFilter.value.normalize("NFKC").trim().toLocaleLowerCase();
    let visible = 0;
    entries.forEach((entry, index) => {
      const matches = !query || searchable[index].includes(query);
      if (entry.hidden === matches) entry.hidden = !matches;
      if (matches) visible += 1;
    });
    count.textContent = `${visible} 句`;
    empty.hidden = visible > 0;
    const clearButton = document.querySelector(".search-clear");
    if (clearButton) clearButton.hidden = !sentenceFilter.value;
  };
  sentenceFilter.addEventListener("input", filterSentences);
  window.addEventListener("pageshow", filterSentences);
  filterSentences();
  // Custom round clear button replacing the native search cancel affordance.
  const searchClear = document.querySelector(".search-clear");
  if (searchClear) {
    searchClear.addEventListener("click", () => {
      sentenceFilter.value = "";
      sentenceFilter.dispatchEvent(new Event("input", { bubbles: true }));
      sentenceFilter.focus({ preventScroll: true });
    });
  }
}

const systemThemeQuery = window.matchMedia?.("(prefers-color-scheme: dark)");
const normalizeThemeMode = (value) => (value === "light" || value === "dark" || value === "system") ? value : "system";
const resolveTheme = (mode) => (mode === "light" || mode === "dark") ? mode : (systemThemeQuery?.matches ? "dark" : "light");

let storedTheme = null;
try {
  storedTheme = localStorage.getItem("context-theme");
} catch {
  // Some browsers restrict storage for pages opened directly from disk.
}
let themeMode = normalizeThemeMode(storedTheme);
root.dataset.themeMode = themeMode;
root.dataset.theme = resolveTheme(themeMode);
if (root.classList.contains("theme-init")) {
  requestAnimationFrame(() => requestAnimationFrame(() => root.classList.remove("theme-init")));
}

// Ensure the header theme button has all 3 icons (system, sun, moon) and its anchored 3-way menu.
let themeDialog = null;
if (themeButton) {
  // The home page has only the theme setting, in the same slot as reading settings.
  themeButton.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M4 17h16M9 4v6M15 14v6"/></svg>';
  themeDialog = document.createElement("dialog");
  themeDialog.className = "theme-popover settings-dialog";
  themeDialog.setAttribute("aria-label", "主题");
  themeDialog.innerHTML = `<div class="theme-menu" role="group" aria-label="主题">
    <button type="button" class="theme-menu-item" data-theme-choice="light"><svg class="theme-menu-icon" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4.2"/><path d="M12 2.5v2.2M12 19.3v2.2M4.7 4.7l1.6 1.6M17.7 17.7l1.6 1.6M2.5 12h2.2M19.3 12h2.2M4.7 19.3l1.6-1.6M17.7 6.3l1.6-1.6"/></svg><span>浅色</span><svg class="theme-menu-check" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 13l4 4L19 7"/></svg></button>
    <button type="button" class="theme-menu-item" data-theme-choice="dark"><svg class="theme-menu-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M20.3 14.6A8.6 8.6 0 0 1 9.4 3.7a8.6 8.6 0 1 0 10.9 10.9Z"/></svg><span>深色</span><svg class="theme-menu-check" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 13l4 4L19 7"/></svg></button>
    <button type="button" class="theme-menu-item" data-theme-choice="system"><svg class="theme-menu-icon" viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="4" width="18" height="13" rx="2.2"/><path d="M8.5 20h7M12 17v3"/></svg><span>系统</span><svg class="theme-menu-check" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 13l4 4L19 7"/></svg></button>
  </div>`;
  document.body.append(themeDialog);
  themeDialog.addEventListener("keydown", (event) => {
    if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
    const items = [...themeDialog.querySelectorAll(".theme-menu-item")];
    const index = items.indexOf(document.activeElement);
    if (index < 0) return;
    event.preventDefault();
    const next = items[(index + (event.key === "ArrowDown" ? 1 : items.length - 1)) % items.length];
    next?.focus();
  });
}

// The header button's label and tooltip describe the current theme mode (system / light / dark).
const syncThemeLabel = () => {
  const effective = root.dataset.theme === "dark" ? "dark" : "light";
  const label = themeMode === "system"
    ? `主题：系统（当前${effective === "dark" ? "深色" : "浅色"}）`
    : themeMode === "dark" ? "主题：深色" : "主题：浅色";
  themeButton?.setAttribute("aria-label", label);
  if (themeButton) themeButton.dataset.tooltip = label;
  themeButton?.setAttribute("aria-pressed", String(effective === "dark"));
  themeButtons.forEach(button => { button.setAttribute("role", "switch"); button.setAttribute("aria-checked", String(effective === "dark")); });
  document.querySelectorAll('[data-theme-choice]').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.themeChoice === themeMode)));
};
syncThemeLabel();

const applyTheme = (next, { persist = true } = {}) => {
  const mode = normalizeThemeMode(next);
  themeMode = mode;
  root.dataset.themeMode = mode;
  root.dataset.theme = resolveTheme(mode);
  if (persist) {
    try {
      localStorage.setItem("context-theme", mode);
    } catch {
      // The theme still changes for this tab when local storage is unavailable.
    }
  }
  syncThemeLabel();
};

window.applyReaderTheme = applyTheme;

const switchThemeMode = (nextMode, event, onBeforeApply) => {
  const mode = normalizeThemeMode(nextMode);
  const nextVisual = resolveTheme(mode);
  const visualChanged = nextVisual !== root.dataset.theme;
  const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  if (!visualChanged || !document.startViewTransition || reduce) {
    onBeforeApply?.();
    applyTheme(mode);
    return;
  }
  const button = event?.currentTarget || themeButton || document.body;
  const rect = button.getBoundingClientRect();
  const fromPointer = event && event.detail > 0 && (event.clientX || event.clientY); // keyboard clicks have detail 0
  const x = fromPointer ? event.clientX : rect.left + rect.width / 2;
  const y = fromPointer ? event.clientY : rect.top + rect.height / 2;
  // The transition snapshot can be taller than innerHeight on mobile (browser toolbars), so size the
  // circle to the largest viewport measure plus a margin; otherwise a far corner pops in at the end.
  const vw = Math.max(innerWidth, document.documentElement.clientWidth, screen.width || 0);
  const vh = Math.max(innerHeight, document.documentElement.clientHeight, screen.height || 0);
  const far = Math.hypot(Math.max(x, vw - x), Math.max(y, vh - y)) + 24;
  root.classList.add("theme-switching");
  let vt;
  try {
    vt = document.startViewTransition(() => {
      onBeforeApply?.(true);
      applyTheme(mode);
    });
  } catch {
    root.classList.remove("theme-switching");
    onBeforeApply?.();
    applyTheme(mode);
    return;
  }
  vt.ready.then(() => {
    root.animate(
      { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${far}px at ${x}px ${y}px)`] },
      { duration: 750, easing: "cubic-bezier(.3,.6,.2,1)", pseudoElement: "::view-transition-new(root)" }
    );
  }).catch(() => {});
  vt.finished.finally(() => root.classList.remove("theme-switching"));
};

const toggleTheme = (event) => {
  const next = root.dataset.theme === "dark" ? "light" : "dark";
  switchThemeMode(next, event);
};
themeButtons.forEach((button) => button.addEventListener("click", toggleTheme));
document.querySelectorAll('[data-theme-choice]').forEach(button => button.addEventListener('click', event => {
  const choice = button.dataset.themeChoice;
  const closeMenu = (instant = false) => {
    if (!themeDialog?.open) return;
    if (instant) { themeDialog._skipFocusRestore = false; themeDialog.close(); }
    else closeOverlay(themeDialog);
  };
  if (choice === themeMode) { closeMenu(); return; }
  switchThemeMode(choice, event, closeMenu);
}));
systemThemeQuery?.addEventListener("change", () => {
  if (themeMode === "system") applyTheme("system", { persist: false });
});

modeButton?.addEventListener("click", () => {
  const englishOnly = document.body.classList.toggle("english-only");
  modeButton.setAttribute("aria-pressed", String(englishOnly));
  modeButton.textContent = englishOnly ? "中英对照" : "仅英文";
});

// Keep the three legacy presets readable by earlier clients. The exact offset
// is additive, so the original differences between English and Chinese remain.
const sizePresets = {small:-2, normal:0, large:2};
const minSize = -3, maxSize = 6;
function readingSizeAnchor() {
  if (!scrollY) return null;
  const line = (siteHeader?.getBoundingClientRect().bottom || 72) + 26;
  if (capsuleArticle && capsuleArticle.querySelector('.article-hero').getBoundingClientRect().bottom >= line) return null;
  const selector = capsuleArticle
    ? '.article-content :is(h2, p[data-paragraph], .translation, .usage-band li), .next-scene'
    : '.sentence-entry:not([hidden]), .fav-item-wrapper:not([hidden])';
  // Avoid forcing layout on every deferred group of the all-articles index.
  const results = document.querySelector('#vocabulary-results');
  if (results) {
    const box = results.getBoundingClientRect();
    for (let y = line; y < innerHeight; y += 28) {
      const row = document.elementsFromPoint(box.left + box.width / 2, y)
        .find(node => node.matches('.vocabulary-entry,.vocabulary-group h2,.vocabulary-group h3'));
      if (row) return row;
    }
    return null;
  }
  for (const node of document.querySelectorAll(selector)) {
    const box = node.getBoundingClientRect();
    if (box.height && box.bottom >= line && box.top < innerHeight) return node;
  }
  return null;
}
function setReadingSize(size, offset, persist = true) {
  if (!Number.isInteger(offset) || offset < minSize || offset > maxSize) {
    offset = Object.hasOwn(sizePresets, size) ? sizePresets[size] : 0;
  }
  const preset = offset < 0 ? 'small' : offset > 0 ? 'large' : 'normal';
  const anchor = persist && Number(root.dataset.sizeOffset) !== offset ? readingSizeAnchor() : null;
  const top = anchor?.getBoundingClientRect().top;
  root.dataset.readingSize = preset;
  root.dataset.sizeOffset = offset;
  root.style.setProperty('--reading-adjustment', `${offset}px`);
  if (anchor) window.scrollBy({top:anchor.getBoundingClientRect().top - top, behavior:'instant'});
  if (fontSizeButtons.length) {
    const [minus, reset, plus] = fontSizeButtons;
    minus.disabled = offset === minSize;
    plus.disabled = offset === maxSize;
    reset.textContent = offset ? `${offset > 0 ? '+' : ''}${offset}` : '默认';
    reset.setAttribute('aria-label', `阅读字号${offset ? `调整 ${offset} 像素` : '默认'}，恢复默认字号`);
    reset.title = '恢复默认字号';
  }
  if (persist) try {
    localStorage.setItem('context-reading-size', preset);
    localStorage.setItem('context-size-offset', String(offset));
  } catch {}
}
let savedSize, savedOffset;
try {
  savedSize = localStorage.getItem('context-reading-size');
  savedOffset = Number(localStorage.getItem('context-size-offset') ?? NaN);
} catch {}
setReadingSize(savedSize, savedOffset, false);
window.applyReadingSize = setReadingSize;
fontSizeButtons.forEach((button, index) => {
  button.removeAttribute('aria-pressed');
  if (index === 1) button.setAttribute('aria-live', 'polite');
  else button.textContent = index ? '+' : '−';
  button.addEventListener('click', () => {
    const offset = index === 1 ? 0 : Number(root.dataset.sizeOffset) + index - 1;
    setReadingSize('normal', offset);
  });
});

// Only a deliberate horizontal touch dismisses a drawer; vertical reading stays native.
// Once a horizontal drag is recognised, the panel follows the finger via the CSS
// `translate` property (it composes with the open/close keyframes on `transform`),
// and on release it either closes (distance or flick velocity) or springs back.
function bindDrawerSwipe(panel, direction, close, enabled) {
  // direction: 1 = swipe right, -1 = swipe left, "down" = bottom sheet pulled down.
  const vertical = direction === "down";
  const dir = vertical ? 1 : direction;
  const SLOP = 10, CLOSE_RATIO = vertical ? 0.22 : 0.35, FLICK_VELOCITY = vertical ? 0.3 : 0.45, FLICK_MIN = 24, SNAP_MS = 200;
  const P = t => vertical ? t.clientY : t.clientX;
  let gesture = null, snapTimer = 0;
  const setOffset = (px) => { panel.style.translate = px ? (vertical ? `0 ${px}px` : `${dir * px}px 0`) : ""; };
  const clearDrag = () => {
    window.clearTimeout(snapTimer);
    panel.classList.remove("is-dragging", "is-snapping");
    panel.style.transition = "";
    setOffset(0);
  };
  const snapBack = () => {
    panel.classList.remove("is-dragging");
    if (!panel.style.translate) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) { clearDrag(); return; }
    panel.classList.add("is-snapping");
    panel.style.transition = `translate ${SNAP_MS}ms cubic-bezier(.22, .61, .36, 1)`;
    setOffset(0);
    snapTimer = window.setTimeout(clearDrag, SNAP_MS + 40);
  };
  // Whatever closes the panel (gesture, button, Esc, backdrop), start clean next time.
  panel.addEventListener("close", clearDrag);
  panel.addEventListener("touchstart", event => {
    if (!enabled() || event.touches.length !== 1 || event.target.closest("input, textarea, [contenteditable]")) {
      if (gesture?.dragging) snapBack();
      gesture = null;
      return;
    }
    const selected = window.getSelection();
    if (selected?.toString().trim() && panel.contains(selected.anchorNode)) { gesture = null; return; }
    clearDrag();
    const touch = event.touches[0];

    let inTopBar = false, fromContent = false;
    if (vertical) {
      const panelRect = panel.getBoundingClientRect();
      const head = panel.querySelector(".mobile-toc-head, .assistant-head");
      const headBottom = head ? head.getBoundingClientRect().bottom : (panelRect.top + 72);
      inTopBar = (touch.clientY >= panelRect.top - 6 && touch.clientY <= headBottom + 10 &&
                  touch.clientX >= panelRect.left && touch.clientX <= panelRect.right) ||
                 Boolean(event.target.closest(".ov-handle, .grab, .mobile-toc-head, .assistant-head"));

      if (inTopBar) {
        if (event.target.closest(".assistant-head-actions button, .ov-close")) {
          gesture = null;
          return;
        }
      } else {
        if (event.target.closest(".mode-list, button, [role='switch']")) {
          gesture = null;
          return;
        }
        const scrollEl = event.target.closest(".chat-scroll, .mobile-toc-sheet, .mobile-mode-sheet") ||
                         panel.querySelector(".chat-scroll, .mobile-toc-sheet, .mobile-mode-sheet");
        if (scrollEl && scrollEl.scrollTop > 0) {
          gesture = null;
          return;
        }
        fromContent = true;
      }
    }

    gesture = {
      x: touch.clientX,
      y: touch.clientY,
      id: touch.identifier,
      dragging: false,
      origin: 0,
      width: 0,
      lastP: P(touch),
      lastT: event.timeStamp,
      velocity: 0,
      inTopBar,
      fromContent
    };
  }, { passive: true });
  panel.addEventListener("touchmove", event => {
    if (!gesture) return;
    const touch = [...event.touches].find(t => t.identifier === gesture.id);
    if (!touch || event.touches.length !== 1) { if (gesture.dragging) snapBack(); gesture = null; return; }

    const curP = P(touch);
    const dt = event.timeStamp - gesture.lastT;
    if (dt > 0) gesture.velocity = 0.8 * ((curP - gesture.lastP) / dt) + 0.2 * gesture.velocity;
    gesture.lastP = curP;
    gesture.lastT = event.timeStamp;

    if (!gesture.dragging) {
      const dx = touch.clientX - gesture.x;
      const dy = touch.clientY - gesture.y;

      if (vertical) {
        if (gesture.fromContent && dy < -SLOP) {
          gesture = null;
          return;
        }
        if (dy > SLOP && dy > Math.abs(dx) * 0.5) {
          gesture.dragging = true;
          gesture.origin = curP;
          gesture.width = panel.getBoundingClientRect().height || 1;
          panel.classList.add("is-dragging");
        }
      } else {
        if (Math.max(Math.abs(dx), Math.abs(dy)) > SLOP) {
          if (dir * dx > SLOP && Math.abs(dx) > Math.abs(dy) * 1.5) {
            gesture.dragging = true;
            // A coalesced first move may already span most of the drawer.
            gesture.origin = gesture.x + dir * SLOP;
            gesture.width = panel.getBoundingClientRect().width || 1;
            panel.classList.add("is-dragging");
          } else {
            gesture = null;
            return;
          }
        }
      }
    }

    if (!gesture || !gesture.dragging) return;
    if (event.cancelable) event.preventDefault();
    const pull = dir * (curP - gesture.origin);
    const offset = Math.max(0, pull);
    setOffset(offset);
  }, { passive: false });
  panel.addEventListener("touchend", event => {
    if (!gesture) return;
    const g = gesture; gesture = null;
    if (!g.dragging) return;
    const touch = [...event.changedTouches].find(t => t.identifier === g.id);
    const finalP = touch ? P(touch) : g.lastP;
    const distance = vertical ? dir * (finalP - g.y) : dir * (finalP - g.origin);
    const stale = event.timeStamp - g.lastT > 120; // finger paused before lifting: no flick
    const flick = !stale && dir * g.velocity > FLICK_VELOCITY && distance > FLICK_MIN;

    const threshold = vertical
      ? Math.max(64, Math.min(g.width * CLOSE_RATIO, 100))
      : g.width * CLOSE_RATIO;

    if (distance >= threshold || flick) {
      panel.classList.remove("is-dragging");
      if (vertical) close();
      else close({velocity: stale ? 0 : Math.max(0, dir * g.velocity)});
    } else {
      snapBack();
    }
  }, { passive: true });
  panel.addEventListener("touchcancel", () => { if (gesture?.dragging) snapBack(); gesture = null; }, { passive: true });
}
window.bindDrawerSwipe = bindDrawerSwipe;

// All modal panels share outside-click, Escape, animation and focus restoration.
// Closing plays the enter keyframes in reverse and only calls close() on animationend
// (with a duration + 80ms fallback). Re-opening mid-close restarts the enter cleanly.
function overlayDuration(dialog) {
  const raw = getComputedStyle(dialog).animationDuration.split(",")[0].trim();
  const ms = raw.endsWith("ms") ? parseFloat(raw) : parseFloat(raw) * 1000;
  return Number.isFinite(ms) ? ms : 0;
}
function cancelOverlayClose(dialog) {
  if (!dialog) return;
  dialog._cancelClose?.();
  dialog._cancelClose = null;
  window.clearTimeout(dialog._closeTimer);
  dialog.classList.remove("closing");
}
function closeOverlay(dialog) {
  if (!dialog?.open || dialog.classList.contains("closing")) return;
  cancelOverlayClose(dialog);
  dialog.classList.add("closing");
  let done = false;
  const cleanup = () => {
    dialog.removeEventListener("animationend", onEnd);
    window.clearTimeout(dialog._closeTimer);
    if (dialog._cancelClose === cancel) dialog._cancelClose = null;
  };
  const cancel = () => {
    done = true;
    cleanup();
    dialog.classList.remove("closing");
  };
  const finish = () => {
    if (done) return;
    done = true;
    cleanup();
    dialog.classList.remove("closing");
    if (dialog.open) dialog.close();
  };
  const onEnd = (event) => {
    if (event.target === dialog && dialog.classList.contains("closing") && event.animationName !== "veil-in" && event.animationName !== "veil-out") finish();
  };
  dialog._cancelClose = cancel;
  dialog.addEventListener("animationend", onEnd);
  dialog._closeTimer = window.setTimeout(finish, overlayDuration(dialog) + 80);
}
window.closeOverlay = closeOverlay;

// One anchored popover controller for theme, settings and account, on every page.
// Non-modal dialogs keep header controls available for direct switching.
let activeHeaderPopover = null;
function bindHeaderPopover(dialog, selector, bindButtons = true, { alignToOpener = false, focusOnOpen = null } = {}) {
  if (!dialog) return;
  dialog.classList.add('header-popover');
  dialog.setAttribute('aria-modal', 'false');
  const buttons = [...document.querySelectorAll(selector)];
  const headerSurface = siteHeader?.querySelector('.header-pill') || siteHeader;
  const headerTools = siteHeader?.querySelector('.header-end') || siteHeader;
  let opener = null;
  const place = () => {
    if (!dialog.open) return;
    const rect = (alignToOpener && opener ? opener.getBoundingClientRect() : headerTools?.getBoundingClientRect());
    const edge = 12;
    const bottom = Math.max(edge, headerSurface?.getBoundingClientRect().bottom || opener?.getBoundingClientRect().bottom || edge);
    const viewportWidth = document.body.clientWidth;
    const dialogWidth = dialog.getBoundingClientRect().width || 240;
    const right = alignToOpener
      ? Math.max(edge, Math.min(viewportWidth - (rect?.right || viewportWidth - edge), viewportWidth - dialogWidth - edge))
      : Math.max(edge, viewportWidth - (rect?.right || viewportWidth - edge));
    dialog.style.right = `${right}px`;
    dialog.style.left = 'auto';
    dialog.style.top = `${bottom + 10}px`;
    dialog.style.maxHeight = `${Math.max(80, (window.visualViewport?.height || innerHeight) - bottom - 22)}px`;
  };
  const close = () => closeOverlay(dialog);
  const open = button => {
    if (dialog.open && !dialog.classList.contains('closing')) { close(); return false; }
    if (activeHeaderPopover && activeHeaderPopover !== dialog) {
      cancelOverlayClose(activeHeaderPopover);
      activeHeaderPopover._skipFocusRestore = true;
      if (activeHeaderPopover.open) activeHeaderPopover.close();
    }
    opener = button || document.activeElement;
    const wasClosing = dialog.classList.contains('closing');
    cancelOverlayClose(dialog);
    dialog._skipFocusRestore = false;
    closeWord();
    if (!dialog.open) dialog.show();
    else if (wasClosing) void dialog.offsetWidth;
    activeHeaderPopover = dialog;
    buttons.forEach(b => b.setAttribute('aria-expanded', String(b === opener)));
    place();
    const target = focusOnOpen?.() || dialog.querySelector('.signed-in-view:not([hidden]) h2, .auth-view:not([hidden]) h2, [autofocus], h2');
    target?.focus({ preventScroll: true });
    return true;
  };
  buttons.forEach(button => {
    button.setAttribute('aria-expanded', 'false');
    if (bindButtons) button.addEventListener('click', () => open(button));
  });
  document.addEventListener('pointerdown', event => {
    if (!dialog.open || dialog.contains(event.target) || event.target.closest(selector)) return;
    dialog._skipFocusRestore = true;
    close();
  }, true);
  document.addEventListener('keydown', event => {
    if (!dialog.open || event.key !== 'Escape') return;
    event.preventDefault(); event.stopImmediatePropagation(); close();
  }, true);
  dialog.addEventListener('cancel', event => { event.preventDefault(); close(); });
  dialog.addEventListener('close', () => {
    cancelOverlayClose(dialog);
    buttons.forEach(b => b.setAttribute('aria-expanded', 'false'));
    if (activeHeaderPopover === dialog) activeHeaderPopover = null;
    if (!dialog._skipFocusRestore && opener?.isConnected && opener.getClientRects().length) opener.focus({ preventScroll: true });
    dialog._skipFocusRestore = false;
  });
  window.addEventListener('scroll', place, true);
  window.addEventListener('resize', place);
  window.visualViewport?.addEventListener('resize', place);
  siteHeader?.addEventListener('transitionend', place);
  new ResizeObserver(place).observe(dialog);
  return open;
}
window.bindHeaderPopover = bindHeaderPopover;

function syncModalScrollLock(opening = false) {
  const hasModal = opening || Boolean(document.querySelector("dialog[open]:modal"));
  if (hasModal) {
    if (!root.classList.contains("ce-modal-lock")) {
      const hasScrollbar = window.innerWidth > document.documentElement.clientWidth;
      const before = hasScrollbar ? document.body.getBoundingClientRect().width : 0;
      root.classList.add("ce-modal-lock");
      if (hasScrollbar) {
        const delta = Math.max(0, Math.round(document.body.getBoundingClientRect().width - before));
        if (delta) root.style.setProperty("--sbw", `${delta}px`);
      }
    }
  } else if (root.classList.contains("ce-modal-lock")) {
    root.classList.remove("ce-modal-lock");
    root.style.removeProperty("--sbw");
  }
}

// Single source of truth for the library drawer across all pages.
const LIBRARY_CATALOG = [
  ["01", "第1幕", "The Corporate Crisis", "职场与金融"],
  ["02", "第2幕", "The Tech Startup", "技术与工程"],
  ["03", "第3幕", "The Political Campaign", "社会与政治"],
  ["04", "第4幕", "The Long Journey", "日常与出行"],
  ["05", "第5幕", "The Academic Struggle", "学术与心理"],
  ["06", "第6幕", "The Medical Mystery", "医疗与自然"],
  ["07", "第7幕", "The Product Lab", "产品实验室"],
  ["08", "第8幕", "Campus and Community", "社区与校园"],
  ["09", "第9幕", "Technology, Ethics and Media", "技术伦理与创意产业"],
  ["10", "第10幕", "Law and Public Life", "法律危机与公共生活"],
  ["11", "第11幕", "The Dirty Data Cleanup", "脏数据清理行动"],
  ["12", "第12幕", "Countdown to Model Launch", "模型上线倒计时"],
  ["13", "第13幕", "The Midnight System Repair", "午夜系统抢修"],
  ["14", "第14幕", "The Final Decision Before Launch", "发布前的最后决定"],
  ["15", "第15幕", "How the Story Reached Its Readers", "报道如何抵达读者"],
  ["16", "第16幕", "The Payment Portal Breach", "支付门户入侵案"],
  ["17", "第17幕", "A Journey Through the City", "穿城之旅"],
  ["18", "第18幕", "From Forest to Clinic", "从森林到诊室"],
  ["19", "第19幕", "The Benefits Delay Inquiry", "福利延误调查"],
  ["20", "第20幕", "The Transfer After the State Dinner", "国宴后的那笔转账"],
  ["21", "第21幕", "Five Minutes Before the Robot Goes On", "机器人上台前五分钟"],
  ["22", "第22幕", "The Night the City Went Dark", "那晚，整座城都熄了灯"],
  ["23", "第23幕", "The Hall Was Still Open on Friday", "周五，礼堂门还开着"],
  ["24", "第24幕", "Rain Over the Foundry", "芯片厂的那个雨夜"],
  ["25", "第25幕", "Lights Back On at the Old Observatory", "老天文台重新亮灯"]
];

// One modal on every route. Swap the print only when the most recent
// hover/focus request has decoded, even if the pointer crosses many rows.
function installLibrary(dialog, nav, prefix, currentAct) {
  const heading = dialog.querySelector('.library-heading');
  const panels = dialog.querySelector('.library-panels');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const desktop = matchMedia('(min-width:1024px)');
  const links = document.createElement('nav');
  links.className = 'library-destinations';
  links.setAttribute('aria-label','站内导航');
  for (const [folder,label] of [['','首页'],['vocabulary/','词汇表'],['favorites/','生词本'],['sentences/','句子收藏']]) {
    const link = document.createElement('a');
    link.href = `${prefix}${folder}index.html`;
    link.textContent = label;
    if (location.pathname.replace(/index\.html$/, '') === link.pathname.replace(/index\.html$/, '')) {
      link.setAttribute('aria-current','page');
    }
    links.append(link);
  }
  heading.innerHTML = '<span lang="en">Index</span>阅读库';
  heading.after(links);
  const preview = document.createElement('figure');
  preview.className = 'library-preview';
  preview.innerHTML = '<div class="library-print"></div><figcaption><span></span><span></span></figcaption>';
  preview.setAttribute('aria-hidden','true');
  const print = preview.firstChild;
  const shell = dialog.querySelector('.library-shell');
  shell.append(preview);
  const rows = [...nav.querySelectorAll('a[data-act]')];
  const active = rows.find(link => link.dataset.act === currentAct) || rows[0];
  let selected, reveal, request = 0;
  async function display(link) {
    if (!link || !desktop.matches || !dialog.open || dialog.classList.contains('closing') || selected === link) return;
    selected?.classList.remove('is-preview');
    selected = link;
    link.classList.add('is-preview');
    const serial = ++request;
    const photo = new Image();
    photo.alt = '';
    photo.src = `${prefix}assets/scenes/${link.dataset.act}.webp`;
    try { await photo.decode(); } catch {
      if (serial !== request) return;
      selected = null;
      link.classList.remove('is-preview');
      return;
    }
    // Keep the current wipe intact. Only the latest decoded request can follow it.
    if (reveal) await reveal.finished.catch(() => {});
    if (serial !== request || !dialog.open || !desktop.matches) return;
    const [number, caption] = preview.querySelectorAll('figcaption span');
    number.textContent = link.querySelector('.library-number').textContent;
    caption.textContent = link.querySelector('em').textContent;
    const old = print.lastChild;
    if (old?.dataset.act === link.dataset.act) return;
    photo.dataset.act = link.dataset.act;
    print.append(photo);
    print.style.setProperty('--scene-name', `scene-${link.dataset.act}`);
    // The curtain alone reveals the initial print.
    if (old && !reduced.matches) {
      const forward = Number(link.dataset.act) < Number(old.dataset.act);
      const start = forward ? 'inset(0 0 100% 0)' : 'inset(100% 0 0 0)';
      reveal = photo.animate([{clipPath:start}, {clipPath:'inset(0)'}],
        {duration:360, easing:'cubic-bezier(.22,.7,.24,1)'});
      caption.getAnimations().forEach(animation => animation.cancel());
      caption.animate([{opacity:.35,transform:'translateY(6px)'},{opacity:1,transform:'none'}],{duration:260});
      await reveal.finished.catch(() => {});
      reveal = null;
    }
    old?.remove();
  }
  nav.addEventListener('pointermove', e => {
    if (e.pointerType === 'mouse') display(e.target.closest('a[data-act]'));
  });
  nav.addEventListener('focusin', e => display(e.target.closest('a[data-act]')));
  nav.addEventListener('keydown', e => {
    const idx = rows.indexOf(e.target);
    if (idx < 0 || e.altKey || e.ctrlKey || e.metaKey) return;
    const next = {ArrowDown:idx+1,ArrowUp:idx-1,Home:0,End:rows.length-1}[e.key];
    if (next == null) return;
    e.preventDefault();
    rows[Math.max(0,Math.min(rows.length-1,next))].focus();
  });
  desktop.addEventListener('change', () => {
    if (desktop.matches && !print.lastChild) {
      const target = selected || active;
      selected = null;
      display(target);
    }
  });

  let curtain, paper, slide;
  function enter() {
    if (currentAct) panels.scrollTop = Math.max(0, active.offsetTop - panels.clientHeight * .34);
    const firstVisible = rows.find(row => row.offsetTop >= panels.scrollTop);
    display(currentAct ? active : firstVisible || active);
    if (reduced.matches) return;
    const timing = {duration:680,easing:'cubic-bezier(.45,.03,.55,.97)',fill:'both'};
    curtain = shell.animate([{clipPath:'inset(0 100% 0 0)'},{clipPath:'inset(0)'}], timing);
    // Cover the underlying crop before the curtain reaches the preview column.
    paper = dialog.animate([{backgroundColor:'transparent'},
      {backgroundColor:'var(--bg)',offset:.44},{backgroundColor:'var(--bg)'}], timing);
    const bounds = panels.getBoundingClientRect();
    const visible = rows.filter(link => {
      const r = link.getBoundingClientRect();
      return r.bottom >= bounds.top && r.top < bounds.bottom;
    });
    visible.forEach((link,i) => link.animate([
      {opacity:0, transform:'translateY(22px)'},{opacity:1,transform:'none'}
    ], {duration:440,delay:130 + Math.min(i,10)*30,easing:'cubic-bezier(.16,1,.3,1)',fill:'backwards'}));
  }
  function exit(swipe) {
    if (dialog.classList.contains('closing')) return;
    if (!curtain || reduced.matches) { dialog.close(); return; }
    dialog.classList.add('closing');
    request++;
    if (swipe) {
      // A swipe moves the entire dialog. Reversing only the inner mask
      // would leave the translated paper stationary after release.
      curtain.pause();
      paper.pause();
      const remaining = Math.max(0, dialog.getBoundingClientRect().right);
      const duration = Math.min(340, Math.max(120, remaining * 1.6 / Math.max(1.1, swipe.velocity)));
      slide = dialog.animate([{translate:dialog.style.translate || '0px'}, {translate:'-100%'}],
        {duration, easing:'cubic-bezier(.25,.5,.45,1)', fill:'both'});
      slide.finished.then(() => dialog.close(), () => {});
      return;
    }
    for (const animation of [curtain, paper]) {
      animation.playbackRate = -1.1;
      animation.play();
    }
    curtain.finished.then(() => dialog.close(), () => {});
  }
  dialog.addEventListener('close', () => {
    slide?.cancel();
    slide = null;
    curtain?.cancel();
    paper?.cancel();
    paper = null;
    reveal?.cancel();
    curtain = null;
    request++;
    selected?.classList.remove('is-preview');
    selected = null;
    print.replaceChildren();
    print.style.removeProperty('--scene-name');
  });
  return {enter, exit};
}

let libraryMotion;
if (libraryDialog) {
  const nav = libraryDialog.querySelector(".library-articles");
  if (nav && !nav.querySelector(".library-item")) {
    const appSrc = document.querySelector('script[src$="app.js"]')?.getAttribute("src") || "app.js";
    const prefix = appSrc.slice(0, appSrc.length - "app.js".length);
    const currentAct = capsuleArticle?.dataset.article ? String(capsuleArticle.dataset.article).padStart(2, "0") : "";
    const frag = document.createDocumentFragment();
    [...LIBRARY_CATALOG].reverse().forEach(([num, label, en, zh]) => {
      const a = document.createElement("a");
      a.dataset.act = num;
      a.className = "library-item" + (currentAct === num ? " is-current" : "");
      a.href = `${prefix}articles/${num}/index.html`;
      if (currentAct === num) a.setAttribute("aria-current", "page");
      const n = document.createElement("span");
      n.className = "library-number";
      n.textContent = label;
      const t = document.createElement("span");
      t.className = "library-title";
      const s = document.createElement("strong");
      s.lang = 'en';
      s.textContent = en;
      const e = document.createElement("em");
      e.textContent = zh;
      t.append(s, e);
      const thumbnail = document.createElement('picture');
      thumbnail.innerHTML = `<source media="(max-width:1023px)" srcset="${prefix}assets/scenes/${num}.webp"><img alt="" loading="lazy" decoding="async">`;
      a.append(n, t, thumbnail);
      frag.append(a);
    });
    nav.append(frag);
    libraryMotion = installLibrary(libraryDialog, nav, prefix, currentAct);
  }
}

function bindReaderDialog(dialog, selector, closeOnLinks = false) {
  if (!dialog) return;
  let opener;
  const buttons = [...document.querySelectorAll(selector)];
  const close = dialog === libraryDialog && libraryMotion ? libraryMotion.exit : () => closeOverlay(dialog);
  buttons.forEach(button => {
    button.setAttribute("aria-expanded", "false");
    button.addEventListener("click", () => {
      const wasClosing = dialog.classList.contains("closing");
      cancelOverlayClose(dialog);
      opener = button;
      if (!dialog.open) {
        closeWord();
        syncModalScrollLock(true);
        dialog.showModal();
        if (dialog === libraryDialog) libraryMotion?.enter();
      } else if (wasClosing) {
        void dialog.offsetWidth;
      }
      buttons.forEach(b => b.setAttribute("aria-expanded", String(b === button)));
      dialog.querySelector("[autofocus], .mode-heading")?.focus({ preventScroll: true });
    });
  });
  if (dialog === libraryDialog) bindDrawerSwipe(dialog, -1, close,
    () => innerWidth < 1024 && dialog.open && !dialog.classList.contains('closing'));
  if (dialog.matches(".mobile-toc-dialog, .mobile-mode-dialog")) bindDrawerSwipe(dialog, "down", close, () => innerWidth < 1024 && dialog.open);
  dialog.addEventListener("cancel", event => { event.preventDefault(); close(); });
  dialog.addEventListener("dismiss", () => close());
  dialog.addEventListener("click", event => {
    if (event.target.closest(".ov-close")) { close(); return; }
    if (event.target === dialog) {
      const rect = dialog.getBoundingClientRect();
      if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) close();
    }
    const link = event.target.closest("a[data-part-target]");
    if (closeOnLinks && link) {
      event.preventDefault();
      closeOverlay(dialog);
      jumpToPart(link);
    }
  });
  dialog.addEventListener("close", () => {
    cancelOverlayClose(dialog);
    syncModalScrollLock();
    buttons.forEach(button => button.setAttribute("aria-expanded", "false"));
    if (opener?.isConnected && opener.getClientRects().length) opener.focus({ preventScroll: true });
  });
}
bindReaderDialog(libraryDialog, ".library-open");

let activeJumpTarget = null;
let activeJumpAt = 0;
let activeJumpCleanup = null;

function highlightJumpTarget(target) {
  if (!target) return;
  const now = Date.now();
  if (activeJumpTarget === target && now - activeJumpAt < 1500) return;
  activeJumpCleanup?.();

  const container = target.closest("p") || target.closest("h2") || target.closest("h1");
  const marks = [];
  const sentenceVocabs = [];

  if (container) {
    const fullText = container.textContent || "";
    const range = document.createRange();
    range.setStart(container, 0);
    range.setEndBefore(target);
    const offset = range.toString().length;

    let sentStart = 0;
    let sentEnd = fullText.length;
    if (container.tagName === "P" && typeof Intl.Segmenter === "function") {
      const locale = container.lang?.toLowerCase().startsWith("zh") ? "zh" : "en";
      const seg = new Intl.Segmenter(locale, { granularity: "sentence" }).segment(fullText).containing(offset);
      if (seg) {
        sentStart = seg.index;
        sentEnd = seg.index + seg.segment.length;
      }
    }
    while (sentStart < sentEnd && /\s/.test(fullText[sentStart])) sentStart++;
    while (sentEnd > sentStart && /\s/.test(fullText[sentEnd - 1])) sentEnd--;

    const walker = document.createTreeWalker(container, NodeFilter.SHOW_TEXT);
    const textNodes = [];
    let pos = 0;
    let cur;
    while ((cur = walker.nextNode())) {
      const len = cur.data.length;
      if (len && pos + len > sentStart && pos < sentEnd) {
        textNodes.push({ node: cur, start: pos, end: pos + len });
      }
      pos += len;
    }

    for (const { node, start } of textNodes) {
      const vocab = node.parentElement?.closest(".vocab");
      if (vocab) {
        if (vocab !== target && !sentenceVocabs.includes(vocab)) {
          vocab.classList.add("is-jump-sentence");
          sentenceVocabs.push(vocab);
        }
        continue;
      }
      const localStart = Math.max(0, sentStart - start);
      const localEnd = Math.min(node.data.length, sentEnd - start);
      if (localEnd <= localStart) continue;
      if (localEnd < node.data.length) node.splitText(localEnd);
      const textSlice = localStart > 0 ? node.splitText(localStart) : node;
      const mark = document.createElement("span");
      mark.className = "jump-sentence-mark";
      textSlice.parentNode?.insertBefore(mark, textSlice);
      mark.append(textSlice);
      marks.push(mark);
    }
  }

  target.classList.add("is-jump-highlight");
  activeJumpTarget = target;
  activeJumpAt = now;

  let cleaned = false;
  const cleanup = () => {
    if (cleaned) return;
    cleaned = true;
    window.clearTimeout(timer);
    target.classList.remove("is-jump-highlight");
    sentenceVocabs.forEach(v => v.classList.remove("is-jump-sentence"));
    marks.forEach(m => {
      if (m.isConnected) m.replaceWith(...m.childNodes);
    });
    container?.normalize();
    if (activeJumpCleanup === cleanup) {
      activeJumpCleanup = null;
      activeJumpTarget = null;
    }
  };
  const timer = window.setTimeout(cleanup, 2450);
  activeJumpCleanup = cleanup;
}
window.highlightJumpTarget = highlightJumpTarget;

if (capsuleArticle) {
  // Older lessons use a separate guidance block. Later lessons keep the
  // explanation inline. Keep their original study anchors and emphasis.
  for (const band of capsuleArticle.querySelectorAll('.usage-band')) {
    const title = document.createElement('i');
    title.lang = 'en';
    title.textContent = 'Language Notes';
    band.querySelector('h3').prepend(title);
    for (const term of band.querySelectorAll('.collocations li > strong')) {
      const text = term.nextSibling;
      const match = text?.nodeValue?.match(/^\s*[(（](.*?)[)）](?:：|\s*$)/);
      if (!match) continue;
      const meaning = document.createElement('span');
      meaning.className = 'meaning';
      meaning.textContent = match[1].replaceAll('/', ' / ');
      text.deleteData(0, match[0].length);
      term.after(meaning);
      if (!text.length && !text.nextSibling) continue;
      const explanation = document.createElement('span');
      explanation.className = 'usage-explanation';
      while (meaning.nextSibling) explanation.append(meaning.nextSibling);
      term.parentElement.classList.add('combined');
      meaning.after(explanation);
    }
  }
  // Constrain each sticky tool to the chapter row. Otherwise it follows the
  // whole grid and floats over the next photograph at the end of the article.
  for (const rail of document.querySelectorAll('.desktop-modes, .desktop-toc')) {
    const track = document.createElement('div');
    track.className = 'reader-track';
    rail.before(track);
    track.append(rail);
  }
  // Keep the original inline word buttons and chapter text for deep links and speech.
  for (const heading of capsuleArticle.querySelectorAll('.part-section > h2')) {
    const start = heading.firstChild;
    const prefix = start?.nodeType === Node.TEXT_NODE && start.data.match(/^Part (\d+):\s*/i);
    if (!prefix) continue;
    const number = document.createElement('span');
    number.className = 'chapter-number';
    number.dataset.number = prefix[1].padStart(2,'0');
    number.textContent = prefix[0];
    start.deleteData(0, prefix[0].length);
    heading.prepend(number);
  }
  const nextScene = capsuleArticle.querySelector('.next-scene-title');
  const nextActions = capsuleArticle.querySelector('.next-scene-actions');
  if (nextScene) nextActions?.remove();
  else nextActions?.querySelector('.next-scene-back')?.remove();
  const nextId = nextScene?.getAttribute('href')?.match(/\.\.\/(\d+)\//)?.[1];
  if (nextId) {
    const photo = new Image();
    photo.className = 'next-plate';
    photo.alt = '';
    photo.loading = 'lazy';
    photo.src = '../../assets/scenes/' + nextId + '.webp';
    photo.style.setProperty('--scene-name', 'scene-' + nextId);
    nextScene.prepend(photo);
  }
  const link = document.createElement("a");
  link.className = "article-vocabulary-link";
  link.href = `../../vocabulary/index.html?a=${encodeURIComponent(capsuleArticle.dataset.article)}`;
  link.textContent = "本篇词汇";
  const end = document.createElement("div");
  end.className = "article-vocabulary-end";
  end.append(link);
  capsuleArticle.querySelector(".article-content")?.after(end);

  const params = new URLSearchParams(location.search);
  const term = params.get("word");
  const sense = params.get("sense");
  const section = term && document.getElementById(location.hash.slice(1));
  if (section?.classList.contains("part-section")) {
    const paragraphParam = params.get("paragraph");
    const para = paragraphParam !== null ? section.querySelector(`[data-panel]:not([hidden]) [data-paragraph="${CSS.escape(paragraphParam)}"]`) : null;
    const scope = para || section;
    // occ is counted within the source paragraph, so it only applies when that paragraph is found.
    const occParam = para && params.has("occ") ? Number(params.get("occ")) : -1;
    const findWords = () => [...scope.querySelectorAll(para ? "[data-term]" : 'h2 [data-term], [data-panel]:not([hidden]) [data-term]')]
      .filter(word => word.getClientRects().length && word.dataset.term.toLowerCase() === term.toLowerCase());
    requestAnimationFrame(() => {
      const words = findWords();
      const target = (Number.isInteger(occParam) && occParam >= 0 && words[occParam])
        || words.find(word => word.dataset.definition?.trim() === sense)
        || words[0];
      if (!target) return;
      target.focus({ preventScroll: true });
      target.scrollIntoView({ block: "center", behavior: "instant" });
      highlightJumpTarget(target);
    });
  }
}
// Holding a library title is neither text selection nor an intentional navigation.
if (libraryDialog) {
  let heldLink = null, suppressLink = null, suppressUntil = 0;
  libraryDialog.addEventListener('touchstart', event => {
    const link = event.target.closest('a'), touch = event.touches[0];
    heldLink = link && event.touches.length === 1 ? { link, time: performance.now(), x: touch.clientX, y: touch.clientY } : null;
  }, { passive: true });
  libraryDialog.addEventListener('touchend', event => {
    const touch = event.changedTouches[0];
    if (heldLink && touch && performance.now() - heldLink.time > 500 && Math.hypot(touch.clientX - heldLink.x, touch.clientY - heldLink.y) < 12) {
      suppressLink = heldLink.link; suppressUntil = performance.now() + 500;
    }
    heldLink = null;
  }, { passive: true });
  libraryDialog.addEventListener('touchcancel', () => heldLink = null, { passive: true });
  libraryDialog.addEventListener('contextmenu', event => event.preventDefault());
  libraryDialog.addEventListener('click', event => {
    if (event.target.closest('a') === suppressLink && performance.now() < suppressUntil) { event.preventDefault(); event.stopImmediatePropagation(); }
    suppressLink = null;
  }, true);
}
if (settingsDialog) {
  const heading = settingsDialog.querySelector('.mobile-toc-head');
  if (heading && !heading.querySelector('.ov-close')) {
    const close = document.createElement('button');
    close.className = 'ov-close'; close.type = 'button'; close.setAttribute('aria-label', '关闭阅读设置');
    close.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
    close.addEventListener('click', () => closeOverlay(settingsDialog));
    heading.append(close);
  }
}
bindHeaderPopover(themeDialog, '.theme-btn', true, {
  alignToOpener: false,
  focusOnOpen: () => themeDialog.querySelector('.theme-menu-item[aria-pressed="true"]') || themeDialog.querySelector('.theme-menu-item')
});
bindHeaderPopover(settingsDialog, '.settings-open');
// The three mobile sheets share the current act's photograph and type scale.
if (mobileTocDialog) {
  const plate = document.querySelector('.article-plate');
  for (const [selector, name] of [
    ['.mobile-toc-dialog', 'Parts'], ['.mobile-mode-dialog', 'Mode'], ['.assistant-panel', 'Ask']
  ]) {
    const sheet = document.querySelector(selector);
    const title = sheet?.querySelector('h2');
    if (!title) continue;
    sheet.classList.add('reader-sheet');
    if (plate) sheet.style.setProperty('--act-photo', `url("${plate.src}")`);
    const label = document.createElement('span');
    label.className = 'sheet-display';
    label.setAttribute('aria-hidden', 'true');
    label.lang = 'en';
    label.textContent = name;
    title.prepend(label);
  }
}
bindReaderDialog(mobileTocDialog, ".mobile-toc-open", true);
bindReaderDialog(document.querySelector(".mobile-mode-dialog"), ".mobile-mode-open");
window.matchMedia("(min-width: 1024px)").addEventListener("change", event => {
  if (event.matches && mobileTocDialog?.open) closeOverlay(mobileTocDialog);
});

function jumpToPart(link) {
  const section = document.getElementById(link.dataset.partTarget);
  if (!section) return;
  // A long smooth scroll can leave a mode switch anchored to the previous Part.
  section.scrollIntoView({ block: "start", behavior: "instant" });
  history.pushState(null, "", link.getAttribute("href"));
  updateScroll();
}
document.querySelectorAll(".desktop-toc a[data-part-target], .article-outline a[data-part-target]").forEach(link => {
  link.addEventListener("click", event => { event.preventDefault(); jumpToPart(link); });
});

let activeWord = null, activeLine = 0;
const pronunciationToggle = wordPopover?.querySelector(".popover-pronunciation-toggle");
const speakButton = wordPopover?.querySelector(".popover-speak");
const audioError = wordPopover?.querySelector(".popover-audio-error");
if (wordPopover) {
  // Keep keyboard order in sync with the term, pronunciation, meaning and actions.
  const definition = wordPopover.querySelector('.popover-definition');
  definition.before(pronunciationToggle);
  definition.after(wordPopover.querySelector('.popover-actions'));
}
const spokenAudio = new Audio();
const audioBase = new URL("audio/", document.querySelector('script[src$="app.js"]')?.src ?? location.href);
const mouseLookup = window.matchMedia("(hover: hover) and (pointer: fine)");
let playbackWord = null;
let playbackRequest = 0;

function showAudioError() {
  if (wordPopover?.open && activeWord === playbackWord && audioError) {
    audioError.hidden = false;
    positionWordPopover();
  } else {
    playbackWord?.classList.add("is-audio-error");
  }
}

function syncPlayback() {
  speakButton?.classList.toggle('is-playing', activeWord === playbackWord &&
    !spokenAudio.paused && !spokenAudio.ended && !spokenAudio.error);
}
for (const event of ['playing','pause','ended','error']) spokenAudio.addEventListener(event, syncPlayback);
spokenAudio.addEventListener("error", showAudioError);
function playWord(word) {
  const file = word?.dataset.audio;
  if (!file) return;
  playbackWord?.classList.remove("is-audio-error");
  playbackWord = word;
  const request = ++playbackRequest;
  if (audioError) audioError.hidden = true;
  spokenAudio.pause();
  spokenAudio.src = new URL(file, audioBase).href;
  spokenAudio.play().catch(error => {
    // Replaying or choosing another word can cancel the previous play request.
    if (request === playbackRequest && error.name !== "AbortError") showAudioError();
  });
}
speakButton?.addEventListener("click", () => playWord(activeWord));

const favButton = wordPopover?.querySelector(".popover-fav");

function updateFavButton(isFav, animate = false) {
  if (!favButton) return;
  favButton.setAttribute("aria-pressed", String(isFav));
  favButton.classList.toggle("is-favorited", Boolean(isFav));
  const textEl = favButton.querySelector(".popover-fav-text") || favButton.querySelector("span");
  if (textEl) textEl.textContent = isFav ? "已收藏" : "收藏";
  favButton.setAttribute("aria-label", isFav ? "取消收藏" : "收藏");
  const svg = favButton.querySelector(".popover-fav-icon") || favButton.querySelector("svg");
  if (svg) {
    if (animate && isFav && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      svg.classList.remove("anim-pop");
      void svg.offsetWidth;
      svg.classList.add("anim-pop");
    } else {
      svg.classList.remove("anim-pop");
    }
  }
}

favButton?.addEventListener("click", (event) => {
  event.stopPropagation();
  if (!activeWord) return;
  const nowFav = window.favorites?.toggleFromWord(activeWord);
  updateFavButton(nowFav, true);
});

window.addEventListener("favorites-changed", () => {
  if (activeWord && wordPopover?.open) {
    const isFav = window.favorites?.isFavorited(activeWord.dataset.term);
    updateFavButton(isFav, false);
  }
});

// Settings: 自动发音 (mobile/touch only, default on). Desktop mouse hover opens the card silently and clicking a word speaks directly.
const AUTO_SPEAK_KEY = "context-auto-speak";
const autoSpeakSwitch = document.getElementById("auto-speak");
autoSpeakSwitch?.closest(".setting-row")?.classList.add("auto-speak-row");
let autoSpeak = true;
try { autoSpeak = localStorage.getItem(AUTO_SPEAK_KEY) !== "off"; } catch { /* storage blocked: default on */ }
const autoSpeakEnabled = () => autoSpeak;
autoSpeakSwitch?.setAttribute("aria-checked", String(autoSpeak));
autoSpeakSwitch?.addEventListener("click", () => {
  autoSpeak = !autoSpeak;
  autoSpeakSwitch.setAttribute("aria-checked", String(autoSpeak));
  try { localStorage.setItem(AUTO_SPEAK_KEY, autoSpeak ? "on" : "off"); } catch { /* this tab only */ }
});

let wordHoverTimer = 0, wordPinned = false, wordCloseTimer = 0, wordLeaveTimer = 0;
let wordOpenScrollY = 0, cancelWordExit = null, lastVocabPointerType = "";
const HOVER_DELAY = 140;
const LEAVE_DELAY = 110;

document.addEventListener("pointerdown", (event) => {
  lastVocabPointerType = event.target.closest?.(".vocab") ? (event.pointerType || "") : "";
}, true);

function closeWord(restoreFocus = false, immediate = false, { stopAudio = true } = {}) {
  if (!wordPopover?.open || wordPopover.classList.contains("closing")) return;
  window.clearTimeout(wordHoverTimer);
  window.clearTimeout(wordLeaveTimer);
  if (stopAudio) spokenAudio.pause();
  const word = activeWord;
  word?.classList.remove("is-word-active");
  const finish = () => {
    window.clearTimeout(wordCloseTimer);
    wordPopover.removeEventListener("animationend", onEnd);
    cancelWordExit = null;
    wordPopover.classList.remove("closing");
    if (wordPopover.open) wordPopover.close();
    word?.setAttribute("aria-expanded", "false");
    if (restoreFocus && word?.isConnected) word.focus({ preventScroll: true });
    if (activeWord === word) activeWord = null;
    wordPinned = false;
  };
  const onEnd = (event) => { if (event.target === wordPopover) finish(); };
  if (immediate || window.matchMedia("(prefers-reduced-motion: reduce)").matches) { finish(); return; }
  cancelWordExit = () => { window.clearTimeout(wordCloseTimer); wordPopover.removeEventListener("animationend", onEnd); cancelWordExit = null; };
  wordPopover.classList.add("closing");
  wordPopover.addEventListener("animationend", onEnd);
  wordCloseTimer = window.setTimeout(finish, overlayDuration(wordPopover) + 80);
}

function positionWordPopover() {
  if (!wordPopover?.open || !activeWord) return;
  const viewport = window.visualViewport;
  const left = viewport?.offsetLeft ?? 0;
  const top = viewport?.offsetTop ?? 0;
  const width = viewport?.width ?? window.innerWidth;
  const height = viewport?.height ?? window.innerHeight;
  const edge = 12;
  const gap = 8;
  // Align to a real line of wrapped text rather than the full paragraph width.
  const lines = [...activeWord.getClientRects()];
  const rect = lines[activeLine] || lines[0] || activeWord.getBoundingClientRect();
  const below = top + height - edge - rect.bottom - gap;
  const above = rect.top - top - edge - gap;
  // Shrink-wrap to the content (CSS width: max-content); only cap the width to the visual viewport.
  wordPopover.style.width = "";
  wordPopover.style.maxWidth = `${Math.min(320, width - edge * 2)}px`;
  wordPopover.style.maxHeight = `${Math.max(60, Math.min(280, Math.max(above, below)))}px`;
  const card = {width:wordPopover.offsetWidth, height:wordPopover.offsetHeight};
  const opensBelow = below >= card.height || below >= above;
  wordPopover.classList.toggle("opens-below", opensBelow);
  wordPopover.style.setProperty("--word-enter-offset", opensBelow ? "-4px" : "4px");
  const y = opensBelow ? rect.bottom + gap : rect.top - gap - card.height;
  wordPopover.style.left = `${Math.max(left + edge, Math.min(rect.left, left + width - card.width - edge))}px`;
  wordPopover.style.top = `${Math.max(top + edge, Math.min(y, top + height - card.height - edge))}px`;
}

function fillWordPopover(word) {
  wordPopover.querySelector(".popover-term").textContent = word.dataset.term;
  const pronunciation = wordPopover.querySelector(".popover-pronunciation");
  const isPhrase = /\s/u.test(word.dataset.term);
  const hasPronunciation = Boolean(word.dataset.pronunciation);
  const collapsePronunciation = isPhrase && (word.dataset.pronunciation?.length > 32 || word.dataset.term.split(/\s+/u).length > 3);
  pronunciation.textContent = hasPronunciation ? `${word.dataset.pronunciationLabel || (isPhrase ? "美式逐词读音" : "美音")} /${word.dataset.pronunciation}/` : "";
  pronunciation.hidden = !hasPronunciation || collapsePronunciation;
  pronunciationToggle.hidden = !hasPronunciation || !collapsePronunciation;
  pronunciationToggle.textContent = "展开逐词读音";
  pronunciationToggle.setAttribute("aria-expanded", "false");
  wordPopover.querySelector(".popover-definition").textContent = word.dataset.definition;
  speakButton.hidden = !word.dataset.audio;
  syncPlayback();
  audioError.hidden = true;
  if (favButton) {
    const isFav = window.favorites?.isFavorited(word.dataset.term);
    updateFavButton(isFav, false);
  }
}

function openWord(word, { pin = false, focus = false } = {}) {
  if (!wordPopover) return;
  window.clearTimeout(wordHoverTimer);
  cancelWordExit?.();
  window.clearTimeout(wordCloseTimer);
  window.clearTimeout(wordLeaveTimer);
  if (activeWord && activeWord !== word) { activeWord.classList.remove("is-word-active"); activeWord.setAttribute("aria-expanded", "false"); }
  // Re-opening mid-close: drop the exit class and restart the enter cleanly.
  const wasClosing = wordPopover.classList.contains("closing");
  wordPopover.classList.remove("closing");
  activeWord = word;
  // Touch and keyboard cards stay pinned; desktop mouse cards never pin.
  wordPinned = pin || wordPinned;
  wordOpenScrollY = window.scrollY;
  word.classList.add("is-word-active");
  word.setAttribute("aria-expanded", "true");
  word.setAttribute("aria-controls", "word-popover");
  fillWordPopover(word);
  // Non-modal: keep the article and other vocabulary buttons interactive.
  if (!wordPopover.open) wordPopover.show();
  else if (wasClosing) void wordPopover.offsetWidth;
  if (focus) word.focus({ preventScroll: true });
  positionWordPopover();
}

// Desktop hover cards close once the pointer has left both the word and the card for 110ms,
// without cutting off pronunciation audio already playing.
function scheduleWordLeaveClose() {
  if (wordPinned) return;
  window.clearTimeout(wordLeaveTimer);
  window.clearTimeout(wordHoverTimer);
  wordLeaveTimer = window.setTimeout(() => {
    if (!wordPinned && !wordPopover?.matches(":hover")) closeWord(false, false, { stopAudio: false });
  }, LEAVE_DELAY);
}

function clickWordMouse(word) {
  if (!wordPopover) return;
  window.clearTimeout(wordHoverTimer);
  window.clearTimeout(wordLeaveTimer);
  if (activeWord !== word || !wordPopover.open || wordPopover.classList.contains("closing")) {
    wordPinned = false;
    openWord(word);
  }
  if (word.dataset.audio) playWord(word);
}

function bindVocabularyWord(word) {
  function rememberLine(event) {
    if (wordPinned && activeWord !== word && wordPopover?.open) return;
    activeLine = Math.max(0, [...word.getClientRects()].findIndex(r =>
      event.clientY >= r.top && event.clientY <= r.bottom));
  }
  word.addEventListener("pointerenter", (event) => {
    rememberLine(event);
    if (event.pointerType === "touch" || event.pointerType === "pen" || !mouseLookup.matches) return;
    window.clearTimeout(wordHoverTimer);
    window.clearTimeout(wordLeaveTimer);
    if (activeWord === word && wordPopover?.open && !wordPopover.classList.contains("closing")) return;
    // A keyboard-pinned card stays put until dismissed.
    if (wordPinned && wordPopover?.open && !wordPopover.classList.contains("closing")) return;
    wordHoverTimer = window.setTimeout(() => openWord(word), HOVER_DELAY);
  });
  word.addEventListener("pointerleave", (event) => {
    if (event.pointerType === "touch" || event.pointerType === "pen" || !mouseLookup.matches) return;
    window.clearTimeout(wordHoverTimer);
    if (activeWord !== word || !wordPopover?.open) return;
    scheduleWordLeaveClose();
  });
  word.addEventListener("click", (event) => {
    rememberLine(event);
    const pointerType = event.pointerType || lastVocabPointerType;
    lastVocabPointerType = "";
    const isTouchOrPen = pointerType === "touch" || pointerType === "pen";
    if (!isTouchOrPen && mouseLookup.matches && !wordPinned) clickWordMouse(word);
    else activateWord(word);
  });
  // Vocabulary terms are inline spans (role=button) so long phrases wrap like body text; keep keyboard activation.
  word.addEventListener("keydown", (event) => {
    if (event.key !== "Enter" && event.key !== " ") return;
    event.preventDefault();
    if (event.repeat) return;
    activeLine = 0;
    activateWord(word);
  });
}
document.querySelectorAll(".vocab").forEach(bindVocabularyWord);

function activateWord(word) {
  if (!wordPopover) return;
  if (activeWord === word && wordPopover.open && wordPinned && !wordPopover.classList.contains("closing")) { closeWord(); return; }
  const wasClosing = wordPopover.classList.contains("closing") && activeWord === word;
  openWord(word, { pin: true });
  if (wasClosing) wordPinned = true;
  if (word.dataset.audio && autoSpeakEnabled()) playWord(word);
}

wordPopover?.addEventListener("pointerenter", () => {
  if (!mouseLookup.matches) return;
  window.clearTimeout(wordHoverTimer);
  window.clearTimeout(wordLeaveTimer);
});
wordPopover?.addEventListener("pointerleave", (event) => {
  if (!mouseLookup.matches || event.pointerType === "touch") return;
  scheduleWordLeaveClose();
});
document.querySelector(".popover-close")?.addEventListener("click", () => closeWord(true));
// Other scripts (reading-modes.js) close the card through this instead of the hidden button.
window.closeWordPopover = closeWord;
// Mobile/keyboard rule: while a pinned card is open, any tap outside it (another word included) only closes it
// and swallows the tap so the next tap opens the other word. Unpinned desktop hover cards close without swallowing.
document.addEventListener("click", (event) => {
  if (!wordPopover?.open || wordPopover.classList.contains("closing") || wordPopover.contains(event.target)) return;
  const word = event.target.closest?.(".vocab");
  if (word && word === activeWord) return;
  if (word && !wordPinned) return;
  const wasPinned = wordPinned;
  closeWord();
  if (wasPinned) {
    event.preventDefault();
    event.stopImmediatePropagation();
  }
}, true);
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && wordPopover?.open) { event.preventDefault(); closeWord(true); }
});
// Survive small scrolls by following the word; more than a viewport since opening, close.
function wordScrollGuard() {
  if (!wordPopover?.open) return;
  if (Math.abs(window.scrollY - wordOpenScrollY) > window.innerHeight) closeWord();
  else positionWordPopover();
}
window.addEventListener("scroll", wordScrollGuard, { passive: true });
window.addEventListener("resize", () => closeWord(), { passive: true });
window.visualViewport?.addEventListener("resize", () => closeWord(), { passive: true });
window.visualViewport?.addEventListener("scroll", wordScrollGuard, { passive: true });

// Cache the static reader markup, but measure positions afresh: reading mode,
// font size, images and viewport changes can all move the sections.
const readingHero = capsuleArticle?.querySelector('.article-hero');
const readingContext = siteHeader?.querySelector('.header-reading-context');
const readingBrand = siteHeader?.querySelector('.site-name');
const readingPartLabel = readingContext?.querySelector('.header-part');
const readingCounter = mobileTocButton?.querySelector('strong');
const readingSections = [...document.querySelectorAll('.part-section')].map(section => ({
  element: section,
  id: section.id,
  title: section.querySelector('h2')?.textContent.replace(/^Part \d+:\s*/i, '') || ''
}));
const readingTocLinks = [...document.querySelectorAll('[data-part-target]')];
let readingCompact = null, readingScrolled = null, readingPartIndex = -1, readingRatio = -1;
let scrollFrame = 0;

function updateScroll() {
  // Read layout before changing styles/text, avoiding repeated forced layouts
  // within the same scroll update. The header's outer box never animates.
  const y = window.scrollY;
  const viewportHeight = window.innerHeight;
  const scrollable = document.documentElement.scrollHeight - viewportHeight;
  const ratio = scrollable > 0 ? Math.max(0, Math.min(1, y / scrollable)) : 0;
  let compact = false;
  if (readingHero && readingContext) {
    const heroBottom = readingHero.getBoundingClientRect().bottom;
    const boundary = siteHeader.getBoundingClientRect().bottom;
    // A small return margin absorbs subpixel/touch jitter at the boundary.
    compact = heroBottom < boundary + (readingCompact ? 6 : 0);
  }
  let currentIndex = 0;
  const readingLine = viewportHeight * .3;
  readingSections.forEach((section, index) => {
    if (section.element.getBoundingClientRect().top <= readingLine) currentIndex = index;
  });

  if (progress && ratio !== readingRatio) {
    progress.style.transform = `scaleX(${ratio})`;
    readingRatio = ratio;
  }
  const scrolled = y > 10;
  if (readingScrolled !== scrolled) {
    siteHeader?.classList.toggle('scrolled', scrolled);
    readingScrolled = scrolled;
  }
  if (readingContext && readingCompact !== compact) {
    siteHeader.classList.toggle('is-reading', compact);
    readingContext.tabIndex = compact ? 0 : -1;
    readingContext.setAttribute('aria-hidden', String(!compact));
    readingBrand.tabIndex = compact ? -1 : 0;
    readingBrand.setAttribute('aria-hidden', String(compact));
    readingCompact = compact;
  }
  if (readingSections.length && currentIndex !== readingPartIndex) {
    const current = readingSections[currentIndex];
    if (readingContext) {
      readingContext.href = `#${current.id}`;
      const partNumber = document.createElement('span');
      partNumber.className = 'header-part-number';
      partNumber.textContent = String(currentIndex + 1).padStart(2, '0');
      readingPartLabel.replaceChildren(partNumber, ' ', current.title);
      readingContext.setAttribute('aria-label', readingContext.dataset.actLabel + '，' +
        readingContext.querySelector('.header-title').textContent + `，第${currentIndex + 1}部分，` + current.title);
    }
    if (mobileTocButton) {
      readingCounter.textContent = String(currentIndex + 1).padStart(2, '0');
      mobileTocButton.setAttribute('aria-label', `打开本篇大纲，当前第 ${currentIndex + 1} 部分，共 ${readingSections.length} 部分`);
    }
    readingTocLinks.forEach(link => {
      const active = link.dataset.partTarget === current.id;
      link.classList.toggle('is-active', active);
      if (active) link.setAttribute('aria-current', 'true');
      else link.removeAttribute('aria-current');
    });
    readingPartIndex = currentIndex;
  }
}

function scheduleScrollUpdate() {
  if (scrollFrame) return;
  scrollFrame = requestAnimationFrame(() => {
    scrollFrame = 0;
    updateScroll();
  });
}
updateScroll();
window.addEventListener('scroll', scheduleScrollUpdate, { passive: true });
window.addEventListener('resize', scheduleScrollUpdate, { passive: true });
window.addEventListener('pageshow', scheduleScrollUpdate);
// Refresh even without a scroll event after font/mode/size changes.
if (capsuleArticle) new ResizeObserver(scheduleScrollUpdate).observe(capsuleArticle);

// comps README QA-12: the mobile reading dock slides away while the next-act band is on screen (no 84px reserve at page end).
(() => {
  const dock = document.querySelector(".reader-tools"), band = document.querySelector(".next-scene");
  if (!dock || !band || !("IntersectionObserver" in window)) return;
  new IntersectionObserver(([entry]) => dock.classList.toggle("is-hidden", entry.isIntersecting || entry.boundingClientRect.top < 0), { threshold: 0 }).observe(band);
})();
// 生词本 page controller
(() => {
  const favoritesPage = document.querySelector(".favorites-page");
  if (!favoritesPage) return;

  const listEl = document.querySelector("#favorites-list");
  const countEl = document.querySelector("#favorites-count");
  const modeGroupEl = document.querySelector("#favorites-mode");
  const modeButtons = document.querySelectorAll("#favorites-mode button");
  const emptyEl = document.querySelector("#favorites-empty");
  const backSectionEl = document.querySelector("#fav-back-section");
  const filterEl = favoritesPage.querySelector(".wordbook-filter");
  const searchEl = favoritesPage.querySelector("#wordbook-search");
  const sortEl = favoritesPage.querySelector("#wordbook-sort");
  const noMatchEl = favoritesPage.querySelector(".wordbook-no-match");
  const alphabetical = new Intl.Collator("en", { sensitivity:"base", numeric:true });
  sortEl.addEventListener("click", () => {
    sortEl.setAttribute("aria-pressed", String(sortEl.getAttribute("aria-pressed") !== "true"));
    render();
  });
  searchEl.addEventListener("input", filterRows);
  function filterRows() {
    const query = searchEl.value.normalize("NFKC").trim().toLowerCase();
    let total = 0, matches = 0;
    for (const row of listEl.children) {
      if (row.classList.contains("is-collapsing")) continue;
      total++;
      row.hidden = !row.dataset.search.includes(query);
      if (!row.hidden) matches++;
    }
    countEl.textContent = query && total ? `${matches} / ${total} 个词` : `共 ${total} 个词`;
    noMatchEl.hidden = !total || matches > 0;
  }
  const toastEl = document.querySelector("#fav-toast");
  const toastMsgEl = document.querySelector("#fav-toast-msg");
  const toastUndoBtn = document.querySelector("#fav-toast-undo");
  const favAudio = new Audio();
  const audioBase = new URL("../audio/", document.querySelector('script[src$="app.js"]')?.src ?? location.href);
  const articleCache = new Map();
  let localAnimatingCount = 0;
  const expandedSet = new Set();
  const removedStack = [];
  let toastTimeout = null;
  const modeKey = "context-vocab-mode";
  let favMode = "en-zh";
  try {
    const savedMode = localStorage.getItem(modeKey)?.trim();
    if (savedMode === "en-zh" || savedMode === "zh-en") favMode = savedMode;
  } catch {}

  function applyFavMode() {
    modeButtons.forEach(btn => {
      btn.setAttribute("aria-pressed", String(btn.dataset.favMode === favMode));
    });
  }
  applyFavMode();
  modeButtons.forEach(btn => {
    btn.addEventListener("click", () => {
      const nextMode = btn.dataset.favMode;
      if (!nextMode || nextMode === favMode) return;
      favMode = nextMode;
      applyFavMode();
      try { localStorage.setItem(modeKey, favMode); } catch {}
      expandedSet.clear();
      render();
    });
  });

  function updateEmptyState(isEmpty) {
    filterEl.hidden = isEmpty;
    if (isEmpty) {
      noMatchEl.hidden = true;
      searchEl.value = "";
    }
    if (emptyEl) emptyEl.hidden = !isEmpty;
    if (backSectionEl) backSectionEl.hidden = isEmpty;
    if (modeGroupEl) modeGroupEl.hidden = isEmpty;
  }

  const ARTICLE_TITLES = {
    "01": "The Corporate Crisis", "1": "The Corporate Crisis",
    "02": "The Tech Startup", "2": "The Tech Startup",
    "03": "The Political Campaign", "3": "The Political Campaign",
    "04": "The Long Journey", "4": "The Long Journey",
    "05": "The Academic Struggle", "5": "The Academic Struggle",
    "06": "The Medical Mystery", "6": "The Medical Mystery",
    "07": "The Product Lab", "7": "The Product Lab",
    "08": "Campus and Community", "8": "Campus and Community",
    "09": "Technology, Ethics and Media", "9": "Technology, Ethics and Media",
    "10": "Law and Public Life",
    "11": "The Dirty Data Cleanup",
    "12": "Countdown to Model Launch",
    "13": "The Midnight System Repair",
    "14": "The Final Decision Before Launch",
    "15": "How the Story Reached Its Readers",
    "16": "The Payment Portal Breach",
    "17": "A Journey Through the City",
    "18": "From Forest to Clinic",
    "19": "The Benefits Delay Inquiry",
    "20": "The Transfer After the State Dinner",
    "21": "Five Minutes Before the Robot Goes On",
    "22": "The Night the City Went Dark",
    "23": "The Hall Was Still Open on Friday",
    "24": "Rain Over the Foundry",
    "25": "Lights Back On at the Old Observatory"
  };

  function isPlaceholderTitle(title) {
    if (!title || typeof title !== "string") return true;
    const t = title.trim();
    if (!t || t === "原文") return true;
    if (/^article\s*\d+$/i.test(t)) return true;
    if (/^文章\s*\d+$/i.test(t)) return true;
    return false;
  }

  function resolveArticleTitle(entry) {
    if (!entry) return "原文";
    const artId = String(entry.article || "").trim();
    const padId = artId.padStart(2, "0");
    const known = ARTICLE_TITLES[artId] || ARTICLE_TITLES[padId];
    if (known) return known;

    const doc = articleCache.get(entry.article);
    if (doc) {
      const h1 = doc.querySelector(".article-hero h1");
      const title = h1?.getAttribute("aria-label") || h1?.textContent?.trim() || doc.title?.split(" · ")[0]?.trim();
      if (title && !isPlaceholderTitle(title)) return title;
    }

    if (entry.title && !isPlaceholderTitle(entry.title)) {
      return entry.title;
    }
    return "原文";
  }

  function escapeRegex(str) {
    return String(str).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  }

  function extractSentenceText(paragraphEl, wordEl, term) {
    if (!paragraphEl) return "";
    const fullText = paragraphEl.textContent || "";
    let wordOffset = -1;
    if (wordEl) {
      try {
        const ownerDoc = paragraphEl.ownerDocument || document;
        const range = ownerDoc.createRange();
        range.setStart(paragraphEl, 0);
        range.setEndBefore(wordEl);
        wordOffset = range.toString().length;
      } catch {
        wordOffset = -1;
      }
    }
    if (wordOffset < 0) {
      wordOffset = term ? fullText.toLowerCase().indexOf(term.toLowerCase()) : 0;
      if (wordOffset < 0) wordOffset = 0;
    }

    let start = wordOffset;
    while (start > 0) {
      const char = fullText[start - 1];
      if (/[。！？\n]/.test(char)) break;
      if (/[.!?]/.test(char) && (start === fullText.length || /\s/.test(fullText[start]))) break;
      start--;
    }
    while (start < wordOffset && /[”’」』"'\s]/.test(fullText[start])) start++;

    let end = wordOffset + (term ? term.length : 0);
    while (end < fullText.length) {
      const char = fullText[end];
      if (/[。！？\n]/.test(char)) {
        end++;
        while (end < fullText.length && /[”’」』"']/.test(fullText[end])) end++;
        break;
      }
      if (/[.!?]/.test(char) && (end + 1 === fullText.length || /\s|[”’」』"']/.test(fullText[end + 1]))) {
        end++;
        while (end < fullText.length && /[”’」』"']/.test(fullText[end])) end++;
        break;
      }
      end++;
    }

    const sentence = fullText.slice(start, end).trim();
    return sentence.length > 0 ? sentence.slice(0, 1200) : fullText.trim().slice(0, 1200);
  }

  async function resolveEnglishSentence(entry) {
    if (!entry) return "";
    if (entry.sentence && !/[\u4e00-\u9fa5]/.test(entry.sentence)) return entry.sentence;
    if (!entry.article || !entry.part || entry.part === "title") return "";

    try {
      let doc = articleCache.get(entry.article);
      if (!doc) {
        const resp = await fetch(`../articles/${entry.article}/index.html`);
        if (!resp.ok) return "";
        const text = await resp.text();
        const parser = new DOMParser();
        doc = parser.parseFromString(text, "text/html");
        articleCache.set(entry.article, doc);
      }
      const section = doc.getElementById(entry.part);
      const engPanel = section?.querySelector('[data-panel="english"]');
      if (!engPanel) return "";

      const termKey = (entry.term || "").trim().toLowerCase();
      const occ = Number.isInteger(entry.occurrence) ? entry.occurrence : 0;
      const paragraphIdx = Number.isInteger(entry.paragraph) ? entry.paragraph : 0;

      // 1. Check paragraph at entry.paragraph
      const engPara = engPanel.querySelector(`p[data-paragraph="${paragraphIdx}"]`);
      if (engPara) {
        const sameWords = [...engPara.querySelectorAll(".vocab")].filter(
          el => (el.dataset.term || el.textContent || "").trim().toLowerCase() === termKey
        );
        const targetWord = sameWords[occ] || sameWords[0];
        if (targetWord) {
          const engSentence = extractSentenceText(engPara, targetWord, entry.term);
          if (engSentence && !/[\u4e00-\u9fa5]/.test(engSentence)) {
            entry.sentence = engSentence;
            window.favorites?.updateSentence?.(entry.term, engSentence);
            return engSentence;
          }
        }
      }

      // 2. Search entire engPanel for matching vocab
      const allWords = [...engPanel.querySelectorAll(".vocab")].filter(
        el => (el.dataset.term || el.textContent || "").trim().toLowerCase() === termKey
      );
      if (allWords.length > 0) {
        const targetWord = allWords[occ] || allWords[0];
        const targetPara = targetWord.closest("p[data-paragraph]");
        if (targetPara) {
          const engSentence = extractSentenceText(targetPara, targetWord, entry.term);
          if (engSentence && !/[\u4e00-\u9fa5]/.test(engSentence)) {
            entry.sentence = engSentence;
            window.favorites?.updateSentence?.(entry.term, engSentence);
            return engSentence;
          }
        }
      }

      // 3. Search text in engPanel for term or variants
      const paras = [...engPanel.querySelectorAll("p[data-paragraph]")];
      for (const p of paras) {
        const text = p.textContent || "";
        const lower = text.toLowerCase();
        let matchIdx = lower.indexOf(termKey);
        let matchLen = termKey.length;
        if (matchIdx === -1 && termKey.length >= 4) {
          const stem = termKey.replace(/(ing|ed|es|s|ion|tion|able|ible)$/i, "");
          if (stem.length >= 3) {
            const stemMatch = new RegExp(`\\b${escapeRegex(stem)}[a-z]*\\b`, "i").exec(text);
            if (stemMatch) {
              matchIdx = stemMatch.index;
              matchLen = stemMatch[0].length;
            }
          }
        }
        if (matchIdx !== -1) {
          const engSentence = extractSentenceText(p, null, text.slice(matchIdx, matchIdx + matchLen));
          if (engSentence && !/[\u4e00-\u9fa5]/.test(engSentence)) {
            entry.sentence = engSentence;
            window.favorites?.updateSentence?.(entry.term, engSentence);
            return engSentence;
          }
        }
      }

      // 4. Positional fallback: corresponding English paragraph and sentence
      if (paras.length > 0) {
        const p = paras[Math.min(paragraphIdx, paras.length - 1)];
        const fullText = (p.textContent || "").trim();
        const sentMatches = fullText.match(/[^.!?]+[.!?]+(["'”’\s]|$)/g);
        if (sentMatches && sentMatches.length > 0) {
          const engSentence = sentMatches[0].trim();
          if (engSentence && !/[\u4e00-\u9fa5]/.test(engSentence)) {
            entry.sentence = engSentence;
            window.favorites?.updateSentence?.(entry.term, engSentence);
            return engSentence;
          }
        }
        if (fullText && !/[\u4e00-\u9fa5]/.test(fullText)) {
          entry.sentence = fullText;
          window.favorites?.updateSentence?.(entry.term, fullText);
          return fullText;
        }
      }
    } catch (e) {
      // Fallback
    }
    return "";
  }

  function renderSentenceWithWord(container, sentence, term) {
    container.replaceChildren();
    if (!sentence || /[\u4e00-\u9fa5]/.test(sentence)) {
      if (!sentence) {
        const strong = document.createElement("strong");
        strong.className = "fav-sentence-word";
        strong.textContent = term;
        container.append(strong);
      }
      return;
    }

    const trimmedTerm = (term || "").trim();
    if (!trimmedTerm) {
      container.textContent = sentence;
      return;
    }

    const escaped = escapeRegex(trimmedTerm);
    // 1. Try whole-word match first
    let match = new RegExp(`\\b${escaped}\\b`, "i").exec(sentence);

    // 2. If not found, try variant matching (e.g. specs <-> specifications, or stems)
    if (!match) {
      const lowerTerm = trimmedTerm.toLowerCase();
      let variantPattern = null;
      if (lowerTerm === "specs" || lowerTerm === "spec") {
        variantPattern = "\\b(specifications?|specs?)\\b";
      } else if (lowerTerm === "specifications" || lowerTerm === "specification") {
        variantPattern = "\\b(specifications?|specs?)\\b";
      } else if (trimmedTerm.length >= 4) {
        const stem = trimmedTerm.replace(/(ing|ed|es|s|ion|tion|able|ible)$/i, "");
        if (stem.length >= 3) {
          variantPattern = `\\b${escapeRegex(stem)}[a-z]*\\b`;
        }
      }
      if (variantPattern) {
        match = new RegExp(variantPattern, "i").exec(sentence);
      }
    }

    // 3. Fallback: substring match
    if (!match) {
      const idx = sentence.toLowerCase().indexOf(trimmedTerm.toLowerCase());
      if (idx !== -1) {
        match = { index: idx, 0: sentence.slice(idx, idx + trimmedTerm.length) };
      }
    }

    // 4. If no match at all, show sentence unmarked
    if (!match) {
      container.textContent = sentence;
      return;
    }

    const idx = match.index;
    const matchLen = match[0].length;
    const before = sentence.slice(0, idx);
    const wordText = sentence.slice(idx, idx + matchLen);
    const after = sentence.slice(idx + matchLen);

    if (before) container.append(document.createTextNode(before));
    const strong = document.createElement("strong");
    strong.className = "fav-sentence-word";
    strong.textContent = wordText;
    container.append(strong);
    if (after) container.append(document.createTextNode(after));
  }

  let activeSpeaker, speechVersion = 0;
  function playWordPronunciation(entry, btnEl) {
    const version = ++speechVersion;
    activeSpeaker?.classList.remove("is-playing");
    activeSpeaker = btnEl;
    btnEl.classList.add("is-playing");
    favAudio.pause();
    const cleanup = () => {
      if (version === speechVersion) btnEl.classList.remove("is-playing");
    };
    if (entry.audio) {
      favAudio.src = new URL(entry.audio, audioBase).href;
      favAudio.onended = cleanup;
      favAudio.play().catch(() => {
        if (version === speechVersion) fallbackSpeech(entry.term, cleanup);
      });
      return;
    }
    fallbackSpeech(entry.term, cleanup);
  }

  function fallbackSpeech(term, cleanup) {
    try {
      if ("speechSynthesis" in window) {
        window.speechSynthesis.cancel();
        const utter = new SpeechSynthesisUtterance(term);
        utter.lang = "en-US";
        utter.rate = 0.95;
        utter.onend = cleanup;
        utter.onerror = cleanup;
        window.speechSynthesis.speak(utter);
        setTimeout(cleanup, 1200);
        return;
      }
    } catch (e) {}
    setTimeout(cleanup, 800);
  }

  function showUndoToast(term) {
    if (toastTimeout) clearTimeout(toastTimeout);
    if (toastMsgEl) toastMsgEl.textContent = `已移出 ${term}`;
    if (toastEl) toastEl.classList.add("is-shown");
    toastTimeout = setTimeout(() => {
      if (toastEl) toastEl.classList.remove("is-shown");
      toastTimeout = null;
    }, 5000);
  }

  function toggleExpand(termKey) {
    if (expandedSet.has(termKey)) {
      expandedSet.delete(termKey);
    } else {
      expandedSet.add(termKey);
    }
    const row = document.getElementById(`row-${termKey}`);
    if (row) {
      row.setAttribute("aria-expanded", String(expandedSet.has(termKey)));
    }
  }

  function removeItem(entry) {
    const termKey = (entry.term || "").trim().toLowerCase();
    const wrapper = document.getElementById(`wrapper-${termKey}`);
    const row = document.getElementById(`row-${termKey}`);

    let index = 0;
    if (wrapper && wrapper.parentNode) {
      index = Array.from(wrapper.parentNode.children).indexOf(wrapper);
    }

    removedStack.push({
      entry: { ...entry },
      index,
      wasExpanded: expandedSet.has(termKey)
    });

    expandedSet.delete(termKey);

    localAnimatingCount++;
    window.favorites?.remove(entry.term);

    const remainingCount = (window.favorites?.list() || []).length;
    if (countEl) countEl.textContent = `共 ${remainingCount} 个词`;

    showUndoToast(entry.term);

    const isReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (isReduced) {
      if (wrapper) wrapper.remove();
      localAnimatingCount--;
      if (!localAnimatingCount) safeRender();
      return;
    }

    if (row) row.classList.add("is-fading");

    setTimeout(() => {
      if (wrapper) wrapper.classList.add("is-collapsing");
      setTimeout(() => {
        if (wrapper) wrapper.remove();
        localAnimatingCount--;
        if (!localAnimatingCount) safeRender();
      }, 240);
    }, 180);
  }

  if (toastUndoBtn) {
    toastUndoBtn.addEventListener("click", () => {
      if (removedStack.length === 0) return;
      const { entry, index, wasExpanded } = removedStack.pop();
      const termKey = (entry.term || "").trim().toLowerCase();

      if (wasExpanded) {
        expandedSet.add(termKey);
      }

      localAnimatingCount++;
      window.favorites?.restore(entry);

      render();

      const wrapper = document.getElementById(`wrapper-${termKey}`);
      const row = document.getElementById(`row-${termKey}`);

      const isReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (isReduced || !wrapper || !row) {
        localAnimatingCount--;
        if (toastTimeout) clearTimeout(toastTimeout);
        toastTimeout = null;
        if (toastEl) toastEl.classList.remove("is-shown");
        return;
      }

      wrapper.classList.add("is-collapsing");
      row.classList.add("is-fading");

      requestAnimationFrame(() => {
        wrapper.classList.remove("is-collapsing");
        setTimeout(() => {
          row.classList.remove("is-fading");
          setTimeout(() => {
            localAnimatingCount--;
          }, 180);
        }, 180);
      });

      if (toastTimeout) clearTimeout(toastTimeout);
      toastTimeout = null;
      if (toastEl) toastEl.classList.remove("is-shown");
    });
  }

  function createRowElement(entry, isExpanded) {
    const termKey = (entry.term || "").trim().toLowerCase();
    const isTitle = !entry.sentence?.trim() || entry.part === "title" || entry.mode === "title" || entry.paragraph < 0;
    const hasAudio = Boolean(entry.audio && entry.hasAudio !== false && entry.audio !== "");
    const hasPhonetic = Boolean(entry.pronunciation);
    const reverse = favMode === "zh-en";

    const wrapper = document.createElement("div");
    wrapper.className = "fav-item-wrapper";
    wrapper.dataset.search = `${entry.term} ${entry.definition || ""}`.normalize("NFKC").toLowerCase();
    wrapper.id = `wrapper-${termKey}`;

    const row = document.createElement("article");
    row.className = "fav-row";
    row.id = `row-${termKey}`;
    row.setAttribute("role", "button");
    row.setAttribute("tabindex", "0");
    row.setAttribute("aria-expanded", String(isExpanded));
    row.setAttribute("aria-label", `${reverse ? (entry.definition || entry.term) : entry.term}，点击展开或收起`);

    row.addEventListener("click", (e) => {
      if (e.target.closest("button") || e.target.closest("a")) return;
      toggleExpand(termKey);
    });

    row.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        if (e.target.closest("button") || e.target.closest("a")) return;
        e.preventDefault();
        toggleExpand(termKey);
      }
    });

    const header = document.createElement("div");
    header.className = "fav-header";

    const meta = document.createElement("div");
    meta.className = "fav-main-meta";

    const line1 = document.createElement("div");
    line1.className = "fav-line-1";

    const termSpan = document.createElement("span");
    termSpan.className = "fav-term";
    termSpan.textContent = entry.term;
    line1.appendChild(termSpan);

    if (hasPhonetic) {
      const phoneticSpan = document.createElement("span");
      phoneticSpan.className = "fav-phonetic";
      const pr = entry.pronunciation.trim();
      phoneticSpan.textContent = pr.startsWith("/") ? pr : `/${pr}/`;
      line1.appendChild(phoneticSpan);
    }

    if (hasAudio) {
      const speakerBtn = document.createElement("button");
      speakerBtn.type = "button";
      speakerBtn.className = "fav-speaker-btn";
      speakerBtn.setAttribute("aria-label", `播放 ${entry.term} 发音`);
      speakerBtn.title = "发音";
      speakerBtn.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${studyIcons.sound}</svg>`;
      speakerBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        playWordPronunciation(entry, speakerBtn);
      });
      line1.appendChild(speakerBtn);
    }

    const defP = document.createElement("p");
    defP.className = reverse ? "fav-prompt-zh" : "fav-definition";
    defP.textContent = entry.definition || "";
    // No-op listener makes the definition line its own tap target, so mobile touch adjustment
    // never snaps a tap on it to the nearby speaker button; the click still bubbles to the row toggle.
    defP.addEventListener("click", () => {});

    if (reverse) {
      meta.appendChild(defP);
    } else {
      meta.appendChild(line1);
    }

    const indicator = document.createElement("div");
    indicator.className = "fav-expand-indicator";
    indicator.setAttribute("aria-hidden", "true");
    indicator.innerHTML = `
      <svg class="fav-expand-arrow" viewBox="0 0 24 24">${studyIcons.expand}</svg>
    `;

    header.appendChild(meta);
    header.appendChild(indicator);
    row.appendChild(header);

    const accordion = document.createElement("div");
    accordion.className = "fav-expand-accordion";
    accordion.id = `expanded-${termKey}`;

    const expandContent = document.createElement("div");
    expandContent.className = "fav-expand-content";

    if (reverse) {
      line1.classList.add("fav-answer-line");
      expandContent.appendChild(line1);
    } else if (entry.definition) {
      defP.classList.add("fav-definition-expanded");
      expandContent.appendChild(defP);
    }

    if (isTitle) {
      const titleNote = document.createElement("p");
      titleNote.className = "fav-title-note";
      titleNote.textContent = "这个词出现在文章标题里";
      expandContent.appendChild(titleNote);
    } else {
      const sentenceP = document.createElement("p");
      sentenceP.className = "fav-sentence-p";
      if (/[\u4e00-\u9fa5]/.test(entry.sentence || "") && entry.article && entry.part) {
        sentenceP.textContent = "";
        resolveEnglishSentence(entry).then((engSent) => {
          if (engSent) {
            renderSentenceWithWord(sentenceP, engSent, entry.term);
          }
        });
      } else {
        renderSentenceWithWord(sentenceP, entry.sentence || "", entry.term);
      }
      expandContent.appendChild(sentenceP);
    }

    const actionBar = document.createElement("div");
    actionBar.className = "fav-action-bar";

    const realTitle = resolveArticleTitle(entry);
    if (entry.title !== realTitle && realTitle !== "原文") {
      entry.title = realTitle;
      window.favorites?.updateTitle?.(entry.term, realTitle);
    }

    let sourceHref = "#";
    if (isTitle) {
      sourceHref = `../articles/${entry.article}/index.html?part=title&word=${encodeURIComponent(entry.term)}#title`;
    } else {
      const part = entry.part || "part-1";
      const paragraph = Number.isInteger(entry.paragraph) ? entry.paragraph : 0;
      const occ = Number.isInteger(entry.occurrence) ? entry.occurrence : 0;
      sourceHref = `../articles/${entry.article}/index.html?part=${part}&paragraph=${paragraph}&occ=${occ}&word=${encodeURIComponent(entry.term)}#${part}`;
    }

    const sourceCapsule = document.createElement("a");
    sourceCapsule.className = "fav-source-capsule";
    sourceCapsule.href = sourceHref;
    sourceCapsule.setAttribute("aria-label", `出自《${realTitle}》`);
    sourceCapsule.textContent = realTitle;
    sourceCapsule.addEventListener("click", (e) => e.stopPropagation());

    const removeBtn = document.createElement("button");
    removeBtn.type = "button";
    removeBtn.className = "fav-remove-action";
    removeBtn.setAttribute("aria-label", `从生词本移出 ${entry.term}`);
    removeBtn.textContent = "移出生词本";
    removeBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      removeItem(entry);
    });

    actionBar.appendChild(sourceCapsule);
    actionBar.appendChild(removeBtn);
    expandContent.appendChild(actionBar);
    accordion.appendChild(expandContent);
    row.appendChild(accordion);
    wrapper.appendChild(row);

    return wrapper;
  }

  function render() {
    const items = window.favorites?.list() || [];
    if (countEl) countEl.textContent = `共 ${items.length} 个词`;
    if (!listEl) return;

    if (items.length === 0) {
      listEl.replaceChildren();
      updateEmptyState(true);
      return;
    }
    updateEmptyState(false);

    if (sortEl.getAttribute("aria-pressed") === "true") {
      items.sort((a, b) => alphabetical.compare(a.term, b.term));
    }

    const fragment = document.createDocumentFragment();
    items.forEach(entry => {
      const termKey = (entry.term || "").trim().toLowerCase();
      const isExpanded = expandedSet.has(termKey);
      fragment.appendChild(createRowElement(entry, isExpanded));
    });

    listEl.replaceChildren(fragment);
    filterRows();
  }

  function safeRender() {
    if (localAnimatingCount > 0) return;
    render();
  }

  function onFavoritesReady() {
    safeRender();
  }

  if (window.favorites) {
    onFavoritesReady();
  } else {
    render();
  }
  window.addEventListener("favorites-changed", onFavoritesReady);
  window.favorites?.onChange?.(onFavoritesReady);
})();



