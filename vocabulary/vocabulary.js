(() => {
  const results = document.querySelector("#vocabulary-results");
  if (!results) return;
  const notesBox = document.querySelector("#vocabulary-notes");
  const tabButtons = [...document.querySelectorAll(".vocabulary-tabs [data-view]")];
  let activeView = "vocab";
  let indexPromise = null;
  let notesPromise = null;
  let notesData = null;

  const picker = document.querySelector("#vocabulary-article");
  const pickerValue = document.querySelector("#vocabulary-article-value");
  const pickerMenu = document.querySelector("#vocabulary-article-menu");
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
  const wordSizeButtons = document.querySelectorAll(".vocabulary-word-size button");
  const direction = document.querySelector(".vocabulary-direction");
  const wordSizeKey = "context-vocabulary-word-size";
  const modeKey = "context-vocab-mode";
  const wordSizeOffsets = [-2, -1, 0, 2, 4];
  const catalog = new Map(LIBRARY_CATALOG.map(([number, act, title]) => [number, { act, title }]));
  const order = [...catalog.keys()];
  const allLabel = "全部词汇";
  const cache = new Map();
  let selected;
  let articles;
  let request = 0;
  let drawVersion = 0;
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

  let vocabMode = "en-zh";
  try {
    const savedMode = localStorage.getItem(modeKey)?.trim();
    if (savedMode === "en-zh" || savedMode === "zh-en") vocabMode = savedMode;
  } catch {}

  function applyMode() {
    direction.setAttribute("aria-checked", String(vocabMode === "zh-en"));
  }
  applyMode();
  function setMode(nextMode) {
    if (nextMode === vocabMode) return;
    vocabMode = nextMode;
    applyMode();
    try { localStorage.setItem(modeKey, vocabMode); } catch {}
    render({ animate: true });
  }
  const track = direction.querySelector(".switch-track");
  let dragStart = null, dragged = false;
  direction.addEventListener("pointerdown", event => {
    if (!event.isPrimary || event.button !== 0) return;
    dragged = false;
    if (event.target !== track) return;
    dragStart = event.clientX;
    track.setPointerCapture(event.pointerId);
  });
  track.addEventListener("pointermove", event => {
    if (dragStart === null || !track.hasPointerCapture(event.pointerId)) return;
    const delta = event.clientX - dragStart;
    if (!dragged && Math.abs(delta) < 4) return;
    dragged = true;
    const offset = (vocabMode === "zh-en" ? 16 : 0) + delta;
    track.style.setProperty("--thumb-x", Math.max(0, Math.min(16, offset)) + "px");
    direction.classList.add("is-dragging");
  });
  track.addEventListener("pointerup", event => {
    if (dragStart === null || !dragged || !event.isPrimary) return;
    const offset = (vocabMode === "zh-en" ? 16 : 0) + event.clientX - dragStart;
    setMode(offset >= 8 ? "zh-en" : "en-zh");
  });
  track.addEventListener("lostpointercapture", () => {
    dragStart = null;
    direction.classList.remove("is-dragging");
    track.style.removeProperty("--thumb-x");
  });
  direction.addEventListener("click", event => {
    if (dragged && event.detail) return;
    setMode(event.target.dataset.vocabMode || (vocabMode === "en-zh" ? "zh-en" : "en-zh"));
  });
  direction.addEventListener("keydown", event => {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    event.preventDefault();
    setMode(event.key === "ArrowLeft" ? "en-zh" : "zh-en");
  });

  let wordSizeStep = wordSizeOffsets.indexOf(0);
  try {
    const savedStep = Number(localStorage.getItem(wordSizeKey)?.trim() || NaN);
    if (Number.isInteger(savedStep) && savedStep >= 0 && savedStep < wordSizeOffsets.length) {
      wordSizeStep = savedStep;
    }
  } catch {}

  const page = results.closest(".vocabulary-page");
  function applyWordSize() {
    page.style.setProperty("--word-size-offset", wordSizeOffsets[wordSizeStep] + "px");
    for (const button of wordSizeButtons) {
      const nextStep = wordSizeStep + Number(button.dataset.wordSizeStep);
      button.disabled = nextStep < 0 || nextStep >= wordSizeOffsets.length;
    }
  }
  applyWordSize();
  for (const button of wordSizeButtons) {
    button.addEventListener("click", () => {
      wordSizeStep += Number(button.dataset.wordSizeStep);
      applyWordSize();
      try { localStorage.setItem(wordSizeKey, String(wordSizeStep)); } catch {}
    });
  }

  const checkIcon = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>';
  const options = new Map();
  for (const [number, { act, title }] of [["all", { act: allLabel }], ...catalog]) {
    const option = node("div", "vocabulary-select-option");
    option.id = "vocabulary-article-option-" + number;
    option.setAttribute("role", "option");
    option.setAttribute("aria-selected", "false");
    option.dataset.value = number;
    const actLabel = node("span", "vocabulary-select-act", act);
    const check = node("span", "vocabulary-select-check");
    check.innerHTML = checkIcon;
    option.append(actLabel);
    if (title) {
      const titleLabel = node("span", "vocabulary-select-title", title);
      titleLabel.lang = "en";
      option.append(titleLabel);
    }
    option.append(check);
    options.set(number, option);
    pickerMenu.append(option);
  }

  // Custom listbox: native <select> popups can't be styled and some webviews keep the native arrow.
  let activeOption = null;
  let menuMotion = null;
  const reduceMenuMotion = matchMedia("(prefers-reduced-motion: reduce)");
  const menuOpen = () => picker.getAttribute("aria-expanded") === "true";

  function animateMenu(opening) {
    pickerMenu.classList.toggle("closing", !opening);
    const finish = () => {
      if (menuOpen() === opening) {
        pickerMenu.hidden = !opening;
        pickerMenu.classList.remove("closing");
      }
    };
    // Playing backwards at time zero would restart at full opacity.
    if (reduceMenuMotion.matches || (!opening && !menuMotion?.currentTime)) {
      menuMotion?.cancel();
      menuMotion = null;
      finish();
      return;
    }
    // Reuse the current frame if the user reverses the menu mid-transition.
    if (opening && !menuMotion) {
      const y = pickerMenu.classList.contains("opens-up") ? 8 : -8;
      menuMotion = pickerMenu.animate([
        {opacity:0, transform:`translateY(${y}px)`},
        {opacity:1, transform:"translateY(0)"}
      ], {duration:200, easing:"cubic-bezier(.35,0,.25,1)", fill:"both"});
    }
    const motion = menuMotion;
    motion.playbackRate = opening ? 1 : -1.15;
    motion.play();
    motion.onfinish = opening ? null : () => {
      if (menuMotion !== motion || motion.playState !== "finished") return;
      finish();
      motion.cancel();
      menuMotion = null;
    };
  }

  function setActiveOption(option, { scroll = true } = {}) {
    activeOption?.classList.remove("is-active");
    activeOption = option || null;
    if (!activeOption) {
      pickerMenu.removeAttribute("aria-activedescendant");
      return;
    }
    activeOption.classList.add("is-active");
    pickerMenu.setAttribute("aria-activedescendant", activeOption.id);
    if (scroll) activeOption.scrollIntoView({ block: "nearest" });
  }

  function openMenu() {
    if (menuOpen()) return;
    pickerMenu.hidden = false;
    const rect = picker.getBoundingClientRect();
    const below = innerHeight - rect.bottom - 16;
    const above = rect.top - document.querySelector(".site-header").getBoundingClientRect().bottom - 16;
    const upward = below < 220 && above > below;
    pickerMenu.classList.toggle("opens-up", upward);
    pickerMenu.style.maxHeight = Math.min(420, Math.max(90, upward ? above : below)) + "px";
    picker.setAttribute("aria-expanded", "true");
    const current = options.get(selected);
    setActiveOption(current, { scroll: false });
    if (current) pickerMenu.scrollTop = current.offsetTop - (pickerMenu.clientHeight - current.offsetHeight) / 2;
    pickerMenu.focus({ preventScroll: true });
    animateMenu(true);
  }

  function closeMenu({ restoreFocus = true } = {}) {
    if (!menuOpen()) return;
    picker.setAttribute("aria-expanded", "false");
    setActiveOption(null);
    animateMenu(false);
    if (restoreFocus) picker.focus({ preventScroll: true });
  }

  function choose(option) {
    closeMenu();
    if (option && option.dataset.value !== selected) {
      selectArticle(option.dataset.value, true);
      showResults();
    }
  }

  function moveActive(offset) {
    const list = [...options.values()];
    const index = list.indexOf(activeOption);
    const nextIndex = index < 0 ? 0 : Math.max(0, Math.min(list.length - 1, index + offset));
    setActiveOption(list[nextIndex]);
  }

  picker.addEventListener("click", () => (menuOpen() ? closeMenu() : openMenu()));
  picker.addEventListener("keydown", event => {
    if (["ArrowDown", "ArrowUp", "Enter", " "].includes(event.key)) {
      event.preventDefault();
      openMenu();
    }
  });
  pickerMenu.addEventListener("keydown", event => {
    const list = [...options.values()];
    switch (event.key) {
      case "ArrowDown": moveActive(1); break;
      case "ArrowUp": moveActive(-1); break;
      case "PageDown": moveActive(5); break;
      case "PageUp": moveActive(-5); break;
      case "Home": setActiveOption(list[0]); break;
      case "End": setActiveOption(list.at(-1)); break;
      case "Enter":
      case " ": choose(activeOption); break;
      case "Escape": closeMenu(); break;
      case "Tab": closeMenu({ restoreFocus: false }); return;
      default: return;
    }
    event.preventDefault();
  });
  pickerMenu.addEventListener("click", event => {
    const option = event.target.closest('[role="option"]');
    if (option) choose(option);
  });
  function previewOption(event) {
    if (!menuOpen() || event.pointerType === "touch") return;
    const option = event.target.closest('[role="option"]') || options.get(selected);
    if (option !== activeOption) setActiveOption(option, { scroll: false });
  }
  pickerMenu.addEventListener("pointermove", previewOption);
  pickerMenu.addEventListener("pointerleave", previewOption);
  const inPicker = target => picker.contains(target) || pickerMenu.contains(target);
  document.addEventListener("pointerdown", event => {
    if (menuOpen() && !inPicker(event.target)) closeMenu({ restoreFocus: false });
  });
  // Outside pointers are handled above; this only catches keyboard/programmatic focus moving elsewhere.
  pickerMenu.addEventListener("focusout", event => {
    if (menuOpen() && event.relatedTarget && !inPicker(event.relatedTarget)) closeMenu({ restoreFocus: false });
  });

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
      before: text.slice(0, start).trimStart(),
      word: word.textContent,
      after: text.slice(start + word.textContent.length).trimEnd()
    };
  }

  function jumpHref(number, source, term, definition) {
    const url = articleUrl(number);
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

  function loadIndex() {
    if (!indexPromise) {
      indexPromise = fetch("index.json").then(r => {
        if (!r.ok) throw new Error("Index unavailable");
        return r.json();
      }).catch(err => {
        indexPromise = null;
        throw err;
      });
    }
    return indexPromise;
  }

  function loadNotes() {
    if (!notesPromise) {
      notesPromise = fetch("notes.json").then(r => {
        if (!r.ok) throw new Error("Notes unavailable");
        return r.json();
      }).then(d => { notesData = d; return d; }).catch(err => {
        notesPromise = null;
        throw err;
      });
    }
    return notesPromise;
  }

  function contextFromSentence(sentence, term) {
    if (!sentence) return null;
    const low = sentence.toLowerCase();
    const needle = String(term || "").toLowerCase();
    const at = low.indexOf(needle);
    if (at < 0) return { before: sentence, word: "", after: "" };
    return {
      before: sentence.slice(0, at),
      word: sentence.slice(at, at + needle.length),
      after: sentence.slice(at + needle.length)
    };
  }

  function buildJumpUrl(number, sense, term) {
    const url = articleUrl(number);
    if (sense.pt) {
      url.searchParams.set("part", sense.pt);
      if (sense.pi >= 0) {
        url.searchParams.set("paragraph", String(sense.pi));
        url.searchParams.set("occ", String(sense.o || 0));
      }
      url.hash = sense.pt;
    }
    url.searchParams.set("word", term);
    url.searchParams.set("sense", sense.d);
    return url.href;
  }

  async function loadArticle(number) {
    if (!cache.has(number)) {
      const loading = loadIndex().then(index => {
        const rawGroups = index.a[number] || [];
        const groups = rawGroups.map(g => ({
          title: g.title,
          entries: g.e.map(e => {
            const termKey = normalized(e.t);
            const senses = e.v.map(s => {
              const sentenceText = s.s >= 0 ? (index.s[s.s] || "") : "";
              return {
                definition: s.d,
                pronunciation: s.p,
                label: s.l,
                audio: s.a,
                pt: s.pt,
                pi: s.pi,
                o: s.o,
                m: s.m,
                sentence: sentenceText,
                context: sentenceText ? contextFromSentence(sentenceText, e.t) : null,
                jumpUrl: buildJumpUrl(number, s, e.t),
                isEnglish: s.m === "english"
              };
            });
            const searchText = normalized([e.t, ...senses.flatMap(
              ({ definition, pronunciation }) => [definition, pronunciation || ""]
            )].join(" "));
            return { term: e.t, termKey, senses, searchText };
          })
        }));
        return { number, groups };
      }).catch(error => {
        cache.delete(number);
        throw error;
      });
      cache.set(number, loading);
    }
    return cache.get(number);
  }

  const player = new Audio();
  const speakerIcon = `<svg viewBox="0 0 24 24" aria-hidden="true">${studyIcons.sound}</svg>`;
  const bookmarkIcon = `<svg viewBox="0 0 24 24" aria-hidden="true">${studyIcons.bookmark}</svg>`;
  const detailIcon = `<svg viewBox="0 0 24 24" aria-hidden="true">${studyIcons.expand}</svg>`;
  let playingButton;
  let playbackVersion = 0;
  let entryId = 0;
  let activeDetail = null;
  let activeToggle = null;

  function setExpanded(toggleEl, detailEl, open) {
    detailEl.classList.toggle("is-open", open);
    detailEl.inert = !open;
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

  function buildPronunciation(term, pronunciation, label, audio) {
    const group = node("span", "vocabulary-pronunciation");
    let phonetics;
    if (pronunciation) {
      phonetics = node("span", "vocabulary-phonetics", "/" + pronunciation.replace(/^\/|\/$/g, "") + "/");
      phonetics.lang = "en-fonipa";
      if (label) phonetics.title = label;
      group.append(phonetics);
    }
    let listen;
    if (/^[\w.-]+\.mp3$/i.test(audio || "")) {
      listen = node("button", "vocabulary-listen");
      listen.type = "button";
      listen.setAttribute("aria-label", "播放 " + term + " 的发音");
      listen.setAttribute("aria-pressed", "false");
      listen.title = "播放发音";
      listen.innerHTML = speakerIcon;
      listen.addEventListener("click", () => play(listen, audio, term));
      if (phonetics) group.append(listen);
    }
    return { group, phonetics, listen };
  }

  function fillContext(detail, context, source, number, term, sense) {
    const { definition, pronunciation, label, audio } = sense;
    const inner = node("div", "vocabulary-context-inner");
    const card = node("div", "vocabulary-context-card");

    const top = node("div", "vocab-card-top");
    if (vocabMode === "zh-en") {
      const answer = node("div", "vocabulary-answer");
      const answerWord = node("strong", "vocabulary-answer-word", term);
      answerWord.lang = "en";
      answer.append(answerWord);
      const { group, phonetics, listen } = buildPronunciation(term, pronunciation, label, audio);
      if (listen && !phonetics) answer.append(listen);
      if (group.childElementCount) answer.append(group);
      top.append(answer);
    } else {
      top.append(node("p", "vocabulary-definition", definition));
    }
    if (context) {
      const jump = node("a", "vocab-card-jump ink-link", "定位到原文");
      jump.href = sense.jumpUrl || articleUrl(number).href;
      jump.setAttribute("aria-label", `在原文中定位 ${term}`);
      top.append(jump);
    }
    card.append(top);

    if (context) {
      const sentence = node("p", "vocabulary-context-quote");
      if (sense.isEnglish) sentence.lang = "en";
      if (context.word) sentence.append(context.before, node("mark", "", context.word), context.after);
      else sentence.textContent = context.before;
      card.append(sentence);
    }

    const lexBox = node("div", "vocabulary-lex-extras");
    window.ceLexicon?.renderCompactExtras(lexBox, term, definition, {
      clipMeta: { ipa: pronunciation || "", definition }
    });
    card.append(lexBox);

    inner.append(card);
    detail.append(inner);
  }

  function createEntry(entry, number) {
    const row = node("li", "vocabulary-entry");
    const senses = node("ul", "vocabulary-senses");
    const reverse = vocabMode === "zh-en";
    for (const sense of entry.senses) {
      const { definition, pronunciation, label, audio } = sense;
      const item = node("li", "vocabulary-sense");
      const context = sense.context;
      const line = node("div", "vocabulary-line");
      const term = node("span", "vocabulary-term");
      let word;
      let phonetics;

      if (reverse) {
        word = node("strong", "vocabulary-word vocabulary-word-zh", definition);
        word.lang = "zh-CN";
        term.append(word);
      } else {
        word = node("strong", "vocabulary-word", entry.term);
        word.lang = "en";
        term.append(word);
        const pron = buildPronunciation(entry.term, pronunciation, label, audio);
        phonetics = pron.phonetics;
        if (pron.listen && !phonetics) term.append(pron.listen);
        if (pron.group.childElementCount) term.append(pron.group);
      }

      const toggle = node("button", "vocabulary-summary");
      const chevron = node("span", "vocabulary-disclosure");
      chevron.innerHTML = detailIcon;
      toggle.append(chevron);
      toggle.type = "button";
      toggle.setAttribute("aria-expanded", "false");
      const action = reverse ? `${definition}，查看英文` : `${entry.term}，查看释义`;
      toggle.setAttribute("aria-label", context ? `${action}与例句` : action);

      const detail = node("div", "vocabulary-context");
      detail.id = "vocabulary-context-" + ++entryId;
      detail.inert = true;
      detail.setAttribute("aria-hidden", "true");
      toggle.setAttribute("aria-controls", detail.id);

      word.setAttribute("aria-hidden", "true");
      if (phonetics) {
        phonetics.id = detail.id + "-phonetics";
        phonetics.setAttribute("aria-hidden", "true");
        toggle.setAttribute("aria-describedby", phonetics.id);
      }

      toggle.addEventListener("click", () => {
        const willOpen = !detail.classList.contains("is-open");
        if (willOpen && !detail.firstChild) fillContext(detail, context, sense, number, entry.term, sense);
        if (willOpen && activeDetail && activeDetail !== detail) {
          setExpanded(activeToggle, activeDetail, false);
        }
        setExpanded(toggle, detail, willOpen);
        activeDetail = willOpen ? detail : null;
        activeToggle = willOpen ? toggle : null;
      });
      line.addEventListener("click", event => {
        if (event.target.closest("button")) return;
        toggle.click();
      });

      const bookmark = node("button", "vocabulary-bookmark");
      bookmark.type = "button";
      bookmark.dataset.favoriteTerm = entry.term;
      bookmark.setAttribute("aria-label", reverse ? "收藏此词" : "收藏 " + entry.term);
      bookmark.innerHTML = bookmarkIcon;
      paintFavorite(bookmark);
      bookmark.addEventListener("click", () => {
        const sourceSentence = sense.sentence || "";
        window.favorites.toggleFromRecord({
          term: entry.term,
          definition,
          pronunciation,
          pronunciationLabel: label,
          audio,
          article: number,
          title: catalog.get(number)?.title || "",
          part: sense.pt || "part-1",
          mode: sense.m || "english",
          paragraph: sense.pi >= 0 ? sense.pi : 0,
          occurrence: sense.o || 0,
          sentence: sourceSentence
        });
        paintFavorite(bookmark, true);
      });
      line.append(term, toggle, bookmark);
      item.append(line, detail);
      senses.append(item);
    }
    row.append(senses);
    return row;
  }

  function showResults() {
    const top = page.querySelector(".vocabulary-heading").getBoundingClientRect().bottom;
    if (top < 72) window.scrollTo({ top:0, behavior:"instant" });
  }

  function render({ animate = false } = {}) {
    if (searchClear) searchClear.hidden = !search.value;
    if (!articles) return;
    stopAudio();
    activeDetail = null;
    activeToggle = null;
    const query = normalized(search.value);
    const onlySaved = savedOnly.getAttribute("aria-checked") === "true";
    const allArticles = selected === "all";
    const version = ++drawVersion;
    const pending = [];
    const all = new Set();
    const matched = new Set();
    const fragment = document.createDocumentFragment();
    for (const { number, groups } of articles) {
      const sections = document.createDocumentFragment();
      for (const group of groups) {
        const matches = [];
        for (const entry of group.entries) {
          all.add(entry.termKey);
          if (!entry.searchText.includes(query)) continue;
          if (onlySaved && !window.favorites.isFavorited(entry.term)) continue;
          matched.add(entry.termKey);
          matches.push(entry);
        }
        if (!matches.length) continue;
        const section = node("section", "vocabulary-group");
        const parts = /^Part (\d+):\s*(.+)$/i.exec(group.title);
        const heading = node(allArticles ? "h3" : "h2", "", parts ? parts[2] : group.title);
        if (parts) {
          const index = node("span", "vocabulary-part", parts[1].padStart(2,"0"));
          heading.prepend(index);
          heading.setAttribute("aria-label", group.title);
        }
        heading.lang = "en";
        const items = node("ul");
        if (allArticles) {
          section.style.setProperty("--estimated-height", `${matches.length * 62 + 64}px`);
          items.style.minHeight = `${matches.length * 62}px`;
        }
        pending.push({items, matches, number});
        section.append(heading, items);
        sections.append(section);
      }
      if (!sections.childElementCount) continue;
      if (allArticles) {
        const { act, title } = catalog.get(number);
        const article = node("section", "vocabulary-article");
        const header = node("header", "vocabulary-article-heading");
        const heading = node("h2", "", act);
        const titleLabel = node("span", "", title);
        titleLabel.lang = "en";
        heading.append(titleLabel);
        const link = node("a", "vocabulary-article-read ink-action", "读原文");
        link.href = articleUrl(number).href;
        link.setAttribute("aria-label", "读原文，" + act);
        header.append(heading, link);
        article.append(header, sections);
        fragment.append(article);
      } else {
        fragment.append(sections);
      }
    }
    const scope = allArticles ? "" : "这篇";
    const empty = !all.size ? scope + "还没有标注词汇。" :
      onlySaved && !query ? scope + "还没有收藏的词。" : "找不到匹配的词汇。";
    if (!matched.size) {
      fragment.append(node("p", "vocabulary-notice", empty));
      if (query || onlySaved) {
        const reset = node("button", "ink-action vocabulary-reset", "清除筛选");
        reset.type = "button";
        reset.onclick = () => {
          search.value = "";
          savedOnly.setAttribute("aria-checked", "false");
          render();
          search.focus({preventScroll:true});
        };
        fragment.append(reset);
      }
    }
    results.replaceChildren(fragment);
    // Build the index in reading order. Yield between batches so that entering
    // a new search or changing direction can cancel a long all-articles draw.
    let groupIndex = 0, entryIndex = 0;
    function drawBatch() {
      if (version !== drawVersion) return;
      const started = performance.now();
      while (groupIndex < pending.length) {
        const {items, matches, number} = pending[groupIndex];
        items.append(createEntry(matches[entryIndex++], number));
        if (entryIndex === matches.length) {
          items.style.removeProperty("min-height");
          groupIndex++;
          entryIndex = 0;
        }
        if (allArticles && performance.now() - started > 10) {
          requestAnimationFrame(drawBatch);
          return;
        }
      }
      results.removeAttribute("aria-busy");
    }
    results.setAttribute("aria-busy", "true");
    drawBatch();
    if (animate && !matchMedia("(prefers-reduced-motion:reduce)").matches) {
      results.firstElementChild?.animate([{opacity:0, transform:"translateY(6px)"}, {opacity:1, transform:"none"}], {duration:220,easing:"ease-out"});
    }
    status.textContent = query || onlySaved ? matched.size + " / " + all.size + " 个词" : "共 " + all.size + " 个词";
    endNavigation.hidden = allArticles || !matched.size || Boolean(query) || onlySaved;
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
        const parameter = number === "all" || url.searchParams.has("article") ? "article" : "a";
        url.searchParams.delete(parameter === "article" ? "a" : "article");
        url.searchParams.set(parameter, number);
        history.pushState(null, "", url);
      }
    }
    selected = number;
    const allArticles = number === "all";
    const article = catalog.get(number);
    document.querySelector(".vocabulary-heading").style.setProperty("--photograph",
      `url("../assets/scenes/${article ? number : "20"}.webp")`);
    pickerValue.textContent = article ? article.act + "  " + article.title : allLabel;
    for (const [value, option] of options) option.setAttribute("aria-selected", String(value === number));
    previous.closest(".vocabulary-step").hidden = allArticles;
    previous.disabled = previousEnd.disabled = allArticles || number === order[0];
    next.disabled = nextEnd.disabled = allArticles || number === order.at(-1);
    read.hidden = allArticles;
    if (allArticles) read.removeAttribute("href");
    else read.href = articleUrl(number).href;

    // Pending article loads are shared across views. Only the latest selection paints.
    const version = ++request;
    ++drawVersion;
    articles = null;
    status.textContent = "正在加载词汇…";
    endNavigation.hidden = true;
    results.replaceChildren();
    results.setAttribute("aria-busy", "true");
    try {
      const loaded = await Promise.all((allArticles ? order : [number]).map(loadArticle));
      if (version !== request) return;
      articles = loaded;
      if (activeView === "notes") {
        loadNotes().then(() => { if (activeView === "notes") renderNotes(); });
      } else {
        render({ animate: true });
      }
    } catch {
      if (version !== request) return;
      status.textContent = "词汇加载失败。";
      results.removeAttribute("aria-busy");
      const retry = node("button", "ink-action vocabulary-reset", "重新加载");
      retry.type = "button";
      retry.addEventListener("click", () => selectArticle(number));
      results.replaceChildren(retry);
    }
  }

  function currentArticle() {
    const params = new URLSearchParams(location.search);
    const number = params.get("article") ?? params.get("a");
    return number === "all" || catalog.has(number) ? number : order[0];
  }

  function step(offset, fromEnd = false) {
    if (selected === "all") return;
    const number = order[order.indexOf(selected) + offset];
    if (!number) return;
    selectArticle(number, true);
    showResults();
    if (fromEnd) {
      window.scrollTo({ top: 0, behavior: "instant" });
      picker.focus({ preventScroll: true });
    }
  }

  previous.addEventListener("click", () => step(-1));
  next.addEventListener("click", () => step(1));
  previousEnd.addEventListener("click", () => step(-1, true));
  nextEnd.addEventListener("click", () => step(1, true));
  function renderNotes() {
    if (!notesBox || !notesData) return;
    if (searchClear) searchClear.hidden = !search.value;
    const query = normalized(search.value);
    const allArticles = selected === "all";
    const frag = document.createDocumentFragment();
    let matchedItems = 0;
    for (const grp of notesData.n) {
      if (!allArticles && grp.a !== selected) continue;
      const hits = grp.items.filter(it => {
        if (!query) return true;
        return normalized([it.e, it.t, it.g || "", grp.at, grp.ptt].join(" ")).includes(query);
      });
      if (!hits.length) continue;
      matchedItems += hits.length;
      const section = node("section", "note-group");
      const head = node("div", "note-group-head");
      const h = node("h2", "note-group-title");
      const actNo = String(Number(grp.a)).padStart(2, "0");
      const ptLabel = String(grp.pt || "").replace(/^part-?/i, "Part ");
      h.append(node("span", "note-group-no", ptLabel ? `${actNo} ${ptLabel}` : actNo));
      const titleSpan = node("span", "", String(grp.ptt || "").replace(/^Part\s+\d+\s*[:：]\s*/i, ""));
      titleSpan.lang = "en";
      h.append(titleSpan);
      const link = node("a", "note-group-jump ink-link", "去原文");
      link.href = `${articleUrl(grp.a).href}#${grp.pt}`;
      head.append(h, link);
      const ul = node("ul", "note-group-list");
      for (const it of hits) {
        const li = node("li", "note-item");
        if (it.e) {
          const expr = node("strong", "note-expr", it.e);
          expr.lang = "en";
          li.append(expr);
        }
        if (it.t) {
          const gloss = String(it.t).trim().replace(/^[（(](.+)[）)]$/, "$1").trim();
          if (gloss) li.append(node("span", "note-gloss", gloss));
        }
        if (it.g) li.append(node("p", "note-guidance", it.g));
        ul.append(li);
      }
      section.append(head, ul);
      frag.append(section);
    }
    notesBox.replaceChildren();
    if (!matchedItems) {
      notesBox.append(node("p", "vocabulary-empty", "没有匹配的搭配与用法。"));
    } else {
      notesBox.append(frag);
    }
    status.textContent = `${matchedItems} 条搭配与用法`;
  }

  function switchView(next) {
    if (next === activeView || !notesBox) return;
    activeView = next;
    for (const btn of tabButtons) {
      btn.setAttribute("aria-selected", String(btn.dataset.view === activeView));
    }
    const isNotes = activeView === "notes";
    document.querySelector(".vocabulary-controls")?.classList.toggle("is-notes-view", isNotes);
    results.hidden = isNotes;
    notesBox.hidden = !isNotes;
    endNavigation.hidden = isNotes || selected === "all";
    savedOnly.hidden = isNotes;
    direction.hidden = isNotes;
    if (isNotes) {
      status.textContent = "正在加载搭配与用法…";
      loadNotes().then(() => {
        if (activeView === "notes") renderNotes();
      }).catch(() => {
        if (activeView === "notes") status.textContent = "搭配与用法加载失败。";
      });
    } else {
      render();
    }
  }

  for (const btn of tabButtons) {
    btn.addEventListener("click", () => switchView(btn.dataset.view));
  }

  search.addEventListener("input", () => {
    if (activeView === "notes") renderNotes();
    else render();
    showResults();
  });
  searchClear?.addEventListener("click", () => {
    search.value = "";
    if (activeView === "notes") renderNotes();
    else render();
    search.focus({ preventScroll: true });
  });
  savedOnly.addEventListener("click", () => {
    savedOnly.setAttribute("aria-checked", String(savedOnly.getAttribute("aria-checked") !== "true"));
    render({ animate: true });
    showResults();
  });
  addEventListener("favorites-changed", () => {
    if (savedOnly.getAttribute("aria-checked") === "true") {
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
