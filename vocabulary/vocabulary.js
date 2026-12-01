(() => {
  const results = document.querySelector("#vocabulary-results");
  if (!results) return;

  const picker = document.querySelector("#vocabulary-article");
  const previous = document.querySelector("#vocabulary-prev");
  const next = document.querySelector("#vocabulary-next");
  const endNavigation = document.querySelector(".vocabulary-end");
  const previousEnd = document.querySelector("#vocabulary-prev-end");
  const nextEnd = document.querySelector("#vocabulary-next-end");
  const search = document.querySelector("#vocabulary-search");
  const searchClear = document.querySelector("#vocabulary-search-clear");
  const savedOnly = document.querySelector("#vocabulary-saved-only");
  const status = document.querySelector("#vocabulary-status");
  const read = document.querySelector("#vocabulary-read");
  const audioStatus = document.querySelector("#vocabulary-audio-status");
  const catalog = new Map(LIBRARY_CATALOG.map(([number, act, title]) => [number, { act, title }]));
  const order = [...catalog.keys()];
  const cache = new Map();
  let selected;
  let groups;
  let request;
  let audioTimer = 0;

  const base = new URL("../", location.href);
  const articleUrl = number => new URL("articles/" + number + "/index.html", base);
  const normalized = value => value.normalize("NFKC").trim().replace(/\s+/g, " ").toLowerCase();
  const node = (tag, className, text) => {
    const element = document.createElement(tag);
    if (className) element.className = className;
    if (text) element.textContent = text;
    return element;
  };

  for (const [number, { act, title }] of catalog) picker.add(new Option(act + " · " + title, number));

  const segmenter = typeof Intl.Segmenter === "function" ? new Intl.Segmenter("en", { granularity: "sentence" }) : null;

  function sourceContext(word) {
    const paragraph = word.closest("p");
    const container = paragraph || word.closest("h2");
    if (!container) return null;
    const range = word.ownerDocument.createRange();
    range.setStart(container, 0);
    range.setEndBefore(word);
    const offset = range.toString().length;
    const fullText = container.textContent;
    const segment = paragraph && segmenter?.segment(fullText).containing(offset);
    const text = segment ? segment.segment : fullText;
    const start = offset - (segment?.index || 0);
    return {
      label: paragraph ? (segment ? "原句" : "原文段落") : "小节标题",
      before: text.slice(0, start).trimStart(),
      word: word.textContent,
      after: text.slice(start + word.textContent.length).trimEnd()
    };
  }

  function jumpHref(source, term, definition) {
    const url = articleUrl(selected);
    const section = source.closest(".part-section");
    const partId = section?.id;
    if (!partId) return url.href;
    const paragraph = source.closest("p[data-paragraph]");
    if (paragraph) {
      const termKey = normalized(term);
      const sameWords = [...paragraph.querySelectorAll(".vocab")].filter(
        el => normalized(el.dataset.term || el.textContent || "") === termKey
      );
      const occ = Math.max(0, sameWords.indexOf(source));
      url.searchParams.set("part", partId);
      url.searchParams.set("paragraph", paragraph.dataset.paragraph);
      url.searchParams.set("occ", String(occ));
    }
    url.searchParams.set("word", term);
    url.searchParams.set("sense", definition);
    url.hash = partId;
    return url.href;
  }

  function collect(html) {
    const doc = new DOMParser().parseFromString(html, "text/html");
    const seen = new Map();
    return [...doc.querySelectorAll(".part-section")].map(section => {
      const heading = section.querySelector("h2");
      const entries = new Map();
      const words = section.querySelectorAll('h2 .vocab, [data-panel="weave"] .vocab, [data-panel="english"] .vocab');
      for (const word of words) {
        const { term, definition, pronunciation, pronunciationLabel, audio } = word.dataset;
        if (!term?.trim() || !definition?.trim()) continue;
        const termKey = normalized(term);
        const senseKey = normalized(definition);
        if (!seen.has(termKey)) seen.set(termKey, new Map());
        const senses = seen.get(termKey);
        if (senses.has(senseKey)) {
          const existing = senses.get(senseKey);
          existing.pronunciation ||= pronunciation;
          existing.label ||= pronunciationLabel;
          existing.audio ||= audio;
          if (!existing.source.closest('[data-panel="english"] p') && word.closest('[data-panel="english"] p') && existing.source.closest(".part-section") === section) {
            existing.source = word;
          }
          continue;
        }
        const sense = { definition: definition.trim(), pronunciation, label: pronunciationLabel, audio, source: word };
        senses.set(senseKey, sense);
        if (!entries.has(termKey)) entries.set(termKey, { term: term.trim(), termKey, senses: [] });
        entries.get(termKey).senses.push(sense);
      }
      return {
        title: heading?.getAttribute("aria-label") || heading?.textContent.trim(),
        entries: [...entries.values()]
      };
    }).filter(group => group.entries.length);
  }

  const player = new Audio();
  const speakerIcon = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M11 5 6 9H3v6h3l5 4V5Zm4 4a4.3 4.3 0 0 1 0 6m3-9a8.5 8.5 0 0 1 0 12"/></svg>';
  const bookmarkIcon = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4h10a1 1 0 0 1 1 1v15l-6-4-6 4V5a1 1 0 0 1 1-1Z"/></svg>';
  const detailIcon = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 10 6 6 6-6"/></svg>';
  const jumpIcon = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h13m-5-5 5 5-5 5"/></svg>';
  let playingButton;
  let playbackVersion = 0;
  let entryId = 0;
  let activeDetail = null;
  let activeToggle = null;

  function setExpanded(toggleEl, detailEl, open) {
    detailEl.classList.toggle("is-open", open);
    detailEl.setAttribute("aria-hidden", String(!open));
    toggleEl.setAttribute("aria-expanded", String(open));
  }

  function hideAudioError() {
    window.clearTimeout(audioTimer);
    audioStatus.classList.remove("is-shown");
    audioStatus.hidden = true;
    audioStatus.textContent = "";
  }

  function showAudioError(message) {
    window.clearTimeout(audioTimer);
    audioStatus.textContent = message;
    audioStatus.hidden = false;
    requestAnimationFrame(() => audioStatus.classList.add("is-shown"));
    audioTimer = window.setTimeout(() => {
      audioStatus.classList.remove("is-shown");
      window.setTimeout(() => {
        if (!audioStatus.classList.contains("is-shown")) audioStatus.hidden = true;
      }, 200);
    }, 3600);
  }

  function stopAudio() {
    playbackVersion++;
    player.pause();
    if (playingButton) playingButton.setAttribute("aria-pressed", "false");
    playingButton = null;
  }
  player.addEventListener("ended", stopAudio);
  addEventListener("pagehide", stopAudio);

  function play(button, filename, term) {
    const wasPlaying = button === playingButton;
    stopAudio();
    hideAudioError();
    if (wasPlaying) return;

    const version = playbackVersion;
    player.src = new URL("audio/" + filename, base).href;
    playingButton = button;
    button.setAttribute("aria-pressed", "true");
    player.play().catch(() => {
      if (version !== playbackVersion) return;
      stopAudio();
      showAudioError(term + " 的发音暂时无法播放，点发音按钮重试。");
    });
  }

  function paintFavorite(button, animate = false) {
    const saved = window.favorites.isFavorited(button.dataset.favoriteTerm);
    button.setAttribute("aria-pressed", String(saved));
    button.title = saved ? "已收藏，点击取消" : "加入生词本";
    if (animate && saved) {
      button.classList.remove("is-popping");
      void button.offsetWidth;
      button.classList.add("is-popping");
    }
  }

  function createEntry(entry) {
    const row = node("li", "vocabulary-entry");
    const senses = node("ul", "vocabulary-senses");
    for (const { definition, pronunciation, label, audio, source } of entry.senses) {
      const item = node("li", "vocabulary-sense");
      const context = sourceContext(source);
      const line = node("div", "vocabulary-line");
      const toggle = node(context ? "button" : "div", "vocabulary-summary");
      const word = node("strong", "vocabulary-word", entry.term);
      word.lang = "en";
      const term = node("span", "vocabulary-term");
      term.append(word);
      if (pronunciation) {
        const phonetics = node("span", "vocabulary-phonetics", "/" + pronunciation.replace(/^\/|\/$/g, "") + "/");
        phonetics.lang = "en-fonipa";
        if (label) phonetics.title = label;
        term.append(phonetics);
      }
      toggle.append(term, node("span", "vocabulary-definition", definition));
      if (context) {
        const chevron = node("span", "vocabulary-disclosure");
        chevron.innerHTML = detailIcon;
        toggle.append(chevron);
        toggle.type = "button";
        toggle.setAttribute("aria-expanded", "false");
        toggle.setAttribute("aria-label", `${entry.term}，${definition}，查看${context.label}`);

        const detail = node("div", "vocabulary-context");
        detail.id = "vocabulary-context-" + ++entryId;
        detail.setAttribute("aria-hidden", "true");
        toggle.setAttribute("aria-controls", detail.id);

        const phonetics = term.querySelector(".vocabulary-phonetics");
        if (phonetics) {
          phonetics.id = detail.id + "-phonetics";
          toggle.setAttribute("aria-describedby", phonetics.id);
        }

        const inner = node("div", "vocabulary-context-inner");
        const card = node("blockquote", "vocabulary-context-card");
        const sentence = node("p", "vocabulary-context-quote");
        if (source.closest('[data-panel="english"]')) sentence.lang = "en";
        sentence.append(context.before, node("mark", "", context.word), context.after);

        const foot = node("div", "vocabulary-context-foot");
        const contextLabel = node("span", "vocabulary-context-label", context.label);
        const jump = node("a", "vocabulary-context-jump");
        jump.href = jumpHref(source, entry.term, definition);
        jump.setAttribute("aria-label", `在原文中定位 ${entry.term}`);
        jump.innerHTML = `<span>定位到原文</span>${jumpIcon}`;
        foot.append(contextLabel, jump);

        card.append(sentence, foot);
        inner.append(card);
        detail.append(inner);

        toggle.addEventListener("click", () => {
          const willOpen = !detail.classList.contains("is-open");
          if (willOpen && activeDetail && activeDetail !== detail) {
            setExpanded(activeToggle, activeDetail, false);
          }
          setExpanded(toggle, detail, willOpen);
          activeDetail = willOpen ? detail : null;
          activeToggle = willOpen ? toggle : null;
        });
        item.append(line, detail);
      } else {
        item.append(line);
      }
      const actions = node("div", "vocabulary-word-actions");
      if (/^[\w.-]+\.mp3$/i.test(audio || "")) {
        const listen = node("button", "vocabulary-listen");
        listen.type = "button";
        listen.setAttribute("aria-label", "播放 " + entry.term + " 的发音");
        listen.setAttribute("aria-pressed", "false");
        listen.title = "播放发音";
        listen.innerHTML = speakerIcon;
        listen.addEventListener("click", () => play(listen, audio, entry.term));
        actions.append(listen);
      }
      const bookmark = node("button", "vocabulary-bookmark");
      bookmark.type = "button";
      bookmark.dataset.favoriteTerm = entry.term;
      bookmark.setAttribute("aria-label", "收藏 " + entry.term);
      bookmark.innerHTML = bookmarkIcon;
      paintFavorite(bookmark);
      bookmark.addEventListener("click", () => {
        const sourceSentence = context ? context.before + context.word + context.after : "";
        window.favorites.toggleFromWord(source, { sourceSentence });
        paintFavorite(bookmark, true);
      });
      actions.append(bookmark);
      line.append(toggle, actions);
      senses.append(item);
    }
    row.append(senses);
    return row;
  }

  function animateListArrival() {
    results.classList.remove("is-entering");
    void results.offsetWidth;
    results.classList.add("is-entering");
  }

  function render({ animate = false } = {}) {
    if (!groups) return;
    stopAudio();
    activeDetail = null;
    activeToggle = null;
    const query = normalized(search.value);
    if (searchClear) searchClear.hidden = !search.value;
    const onlySaved = savedOnly.getAttribute("aria-pressed") === "true";
    const all = new Set();
    const matched = new Set();
    const fragment = document.createDocumentFragment();
    for (const group of groups) {
      const section = node("section", "vocabulary-group");
      const heading = node("h2", "", group.title);
      heading.lang = "en";
      const items = node("ul");
      for (const entry of group.entries) {
        all.add(entry.termKey);
        if (onlySaved && !window.favorites.isFavorited(entry.term)) continue;
        const searchable = [entry.term, ...entry.senses.flatMap(({ definition, pronunciation }) => [definition, pronunciation || ""])].join(" ");
        if (!normalized(searchable).includes(query)) continue;
        matched.add(entry.termKey);
        items.append(createEntry(entry));
      }
      if (items.children.length) {
        section.append(heading, items);
        fragment.append(section);
      }
    }
    const empty = !all.size ? "这篇还没有标注词汇。" :
      onlySaved && !query ? "这篇还没有收藏的词。" : "找不到匹配的词汇。";
    if (!matched.size) fragment.append(node("p", "vocabulary-notice", empty));
    results.replaceChildren(fragment);
    if (animate) animateListArrival();
    status.textContent = query || onlySaved ? matched.size + " / " + all.size + " 个词" : "共 " + all.size + " 个词";
    endNavigation.hidden = !matched.size || Boolean(query) || onlySaved;
  }

  async function selectArticle(number, updateUrl = false) {
    const changed = number !== selected;
    if (changed) {
      search.value = "";
      if (searchClear) searchClear.hidden = true;
      stopAudio();
      hideAudioError();
      if (updateUrl) {
        const url = new URL(location.href);
        url.searchParams.set("a", number);
        history.pushState(null, "", url);
      }
    }
    selected = number;
    picker.value = number;
    previous.disabled = previousEnd.disabled = number === order[0];
    next.disabled = nextEnd.disabled = number === order.at(-1);
    read.href = articleUrl(number).href;
    read.hidden = false;

    request?.abort();
    const controller = new AbortController();
    request = controller;
    groups = cache.get(number);
    if (groups) {
      results.removeAttribute("aria-busy");
      render({ animate: changed });
      return;
    }
    status.textContent = "正在加载词汇…";
    endNavigation.hidden = true;
    results.replaceChildren();
    results.setAttribute("aria-busy", "true");
    try {
      const response = await fetch(articleUrl(number), { signal: controller.signal });
      if (!response.ok) throw new Error("Article unavailable");
      const loaded = collect(await response.text());
      if (controller.signal.aborted) return;
      cache.set(number, loaded);
      groups = loaded;
      render({ animate: true });
    } catch {
      if (controller.signal.aborted) return;
      status.textContent = "词汇加载失败。";
      const retry = node("button", "btn btn-secondary", "重试");
      retry.type = "button";
      retry.addEventListener("click", () => selectArticle(number));
      results.replaceChildren(retry);
    } finally {
      if (request === controller) results.removeAttribute("aria-busy");
    }
  }

  function currentArticle() {
    const number = new URLSearchParams(location.search).get("a");
    return catalog.has(number) ? number : order[0];
  }

  function step(offset, fromEnd = false) {
    const number = order[order.indexOf(selected) + offset];
    if (!number) return;
    selectArticle(number, true);
    if (fromEnd) {
      window.scrollTo({ top: 0, behavior: "instant" });
      picker.focus({ preventScroll: true });
    }
  }

  picker.addEventListener("change", () => selectArticle(picker.value, true));
  previous.addEventListener("click", () => step(-1));
  next.addEventListener("click", () => step(1));
  previousEnd.addEventListener("click", () => step(-1, true));
  nextEnd.addEventListener("click", () => step(1, true));
  search.addEventListener("input", () => render());
  searchClear?.addEventListener("click", () => {
    search.value = "";
    render();
    search.focus({ preventScroll: true });
  });
  savedOnly.addEventListener("click", () => {
    savedOnly.setAttribute("aria-pressed", String(savedOnly.getAttribute("aria-pressed") !== "true"));
    render({ animate: true });
  });
  addEventListener("favorites-changed", () => {
    if (savedOnly.getAttribute("aria-pressed") === "true") {
      const restoreFocus = results.contains(document.activeElement);
      render();
      if (restoreFocus) savedOnly.focus({ preventScroll: true });
    } else {
      results.querySelectorAll("button[data-favorite-term]").forEach(btn => paintFavorite(btn));
    }
  });
  addEventListener("popstate", () => selectArticle(currentArticle()));
  selectArticle(currentArticle());
})();
