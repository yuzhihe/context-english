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
  const audioBase = new URL("audio/", window.ceSiteRoot || new URL("../", location.href));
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
      // Fast path: look up sentence from prebuilt vocabulary/index.json
      if (!articleCache.has("__vocab_index__")) {
        const idxResp = await fetch("../vocabulary/index.json");
        if (idxResp.ok) articleCache.set("__vocab_index__", await idxResp.json());
        else articleCache.set("__vocab_index__", null);
      }
      const vocabIndex = articleCache.get("__vocab_index__");
      const artKey = String(entry.article).padStart(2, "0");
      if (vocabIndex?.a?.[artKey]) {
        const termKey = (entry.term || "").trim().toLowerCase();
        for (const grp of vocabIndex.a[artKey]) {
          for (const item of grp.e) {
            if (item.t.trim().toLowerCase() !== termKey) continue;
            const sense = item.v[0];
            const sent = sense && sense.s >= 0 ? vocabIndex.s[sense.s] : "";
            if (sent && !/[\u4e00-\u9fa5]/.test(sent)) {
              entry.sentence = sent;
              window.favorites?.updateSentence?.(entry.term, sent);
              return sent;
            }
          }
        }
      }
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
    }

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

    const cardHead = document.createElement("div");
    cardHead.className = "fav-card-head";
    const kicker = document.createElement("span");
    kicker.className = "fav-card-kicker";
    kicker.textContent = reverse ? "文中例句" : "文中释义";
    const sourceLink = document.createElement("a");
    sourceLink.className = "fav-source-link ink-link";
    sourceLink.href = sourceHref;
    sourceLink.setAttribute("aria-label", `出自《${realTitle}》`);
    sourceLink.textContent = realTitle;
    sourceLink.addEventListener("click", (e) => e.stopPropagation());
    cardHead.append(kicker, sourceLink);
    expandContent.appendChild(cardHead);

    if (!reverse && entry.definition) {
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

    const removeBtn = document.createElement("button");
    removeBtn.type = "button";
    removeBtn.className = "fav-remove-quiet";
    removeBtn.setAttribute("aria-label", `从生词本移出 ${entry.term}`);
    removeBtn.textContent = "移出生词本";
    removeBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      removeItem(entry);
    });

    const lexBox = document.createElement("div");
    lexBox.className = "fav-lex-extras";
    window.ceLexicon?.renderCompactExtras(lexBox, entry.term, entry.definition || "", {
      clipMeta: { ipa: entry.pronunciation || "", definition: entry.definition || "" },
      trailingEl: removeBtn
    });
    expandContent.appendChild(lexBox);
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



