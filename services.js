(() => {
  const $ = selector => document.querySelector(selector);
  const $$ = selector => [...document.querySelectorAll(selector)];
  const html = document.documentElement;
  const account = $('.account-dialog'), assistant = $('.assistant-panel');
  const article = $('.article[data-article]');
  const siteRoot = new URL('.', document.currentScript?.src || location.origin);
  const base = String(window.CONTEXT_CONFIG?.apiBase || '').replace(/\/$/, '');
  const read = (key, fallback) => { try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; } };
  const save = (key, value) => { try { localStorage.setItem(key, JSON.stringify(value)); } catch {} };
  const unifiedAuth = window.ZyuluxAuth;
  const callback = unifiedAuth?.callback();
  function storedSession() {
    const remembered = read('context-remembered-session', null);
    if (remembered?.token && remembered.expiresAt > Date.now()) return remembered;
    try { return { token: sessionStorage.getItem('context-session') || '' }; }
    catch { return { token: '' }; }
  }
  const initialSession = storedSession();
  let token = initialSession.token, sessionExpiresAt = initialSession.expiresAt || 0;
  let rememberSession = !!sessionExpiresAt;
  let restoringSession = !!token, sessionUnavailable = false;
  let user = null, registering = false, busy = false, syncTimer, scrollTimer, syncedVersion = 0;
  let switchingAccount = false;
  const readingKey = () => user ? `context-reading:${user.id}` : 'context-guest-reading';
  let state = read(readingKey(), { progress: {}, preferences: null, lastArticle: null });
  const favoritesKey = () => user ? `context-favorites:${user.id}` : 'context-guest-favorites';
  const pendingFavKey = () => user ? `context-pending-fav:${user.id}` : 'context-pending-fav:guest';
  let favorites = read(favoritesKey(), {});
  let pendingFavorites = read(pendingFavKey(), {});
  let favSyncTimer = null;
  const favListeners = new Set();
  function notifyFavorites() {
    favListeners.forEach(fn => { try { fn(favorites); } catch {} });
    window.dispatchEvent(new CustomEvent('favorites-changed'));
  }

  const ARTICLE_TITLES = {
    '01': 'The Corporate Crisis', '1': 'The Corporate Crisis',
    '02': 'The Tech Startup', '2': 'The Tech Startup',
    '03': 'The Political Campaign', '3': 'The Political Campaign',
    '04': 'The Long Journey', '4': 'The Long Journey',
    '05': 'The Academic Struggle', '5': 'The Academic Struggle',
    '06': 'The Medical Mystery', '6': 'The Medical Mystery',
    '07': 'The Product Lab', '7': 'The Product Lab',
    '08': 'Campus and Community', '8': 'Campus and Community',
    '09': 'Technology, Ethics and Media', '9': 'Technology, Ethics and Media',
    '10': 'Law and Public Life',
    '11': 'The Dirty Data Cleanup',
    '12': 'Countdown to Model Launch',
    '13': 'The Midnight System Repair',
    '14': 'The Final Decision Before Launch',
    '15': 'How the Story Reached Its Readers',
    '16': 'The Payment Portal Breach',
    '17': 'A Journey Through the City',
    '18': 'From Forest to Clinic',
    '19': 'The Benefits Delay Inquiry',
    '20': 'The Transfer After the State Dinner',
    '21': 'Five Minutes Before the Robot Goes On',
    '22': 'The Night the City Went Dark',
    '23': 'The Hall Was Still Open on Friday',
    '24': 'Rain Over the Foundry',
    '25': 'Lights Back On at the Old Observatory'
  };

  function isPlaceholderTitle(title) {
    if (!title || typeof title !== 'string') return true;
    const t = title.trim();
    if (!t || t === '原文') return true;
    if (/^article\s*\d+$/i.test(t)) return true;
    if (/^文章\s*\d+$/i.test(t)) return true;
    return false;
  }

  function escapeRegex(s) {
    return String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }

  function extractSentence(paragraphEl, wordEl, term) {
    if (!paragraphEl) return '';
    const fullText = paragraphEl.textContent || '';
    let wordOffset = -1;
    if (wordEl) {
      try {
        const doc = paragraphEl.ownerDocument || document;
        const range = doc.createRange();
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

  function toggleFromWord(wordEl, { sourceSentence } = {}) {
    if (!wordEl) return false;
    const term = (wordEl.dataset.term || '').trim();
    if (!term) return false;
    const key = term.toLowerCase();
    const existing = favorites[key];
    const now = Date.now();

    if (existing && !existing.removed) {
      const tombstone = { term: existing.term, removed: true, updatedAt: now };
      favorites[key] = tombstone;
      save(favoritesKey(), favorites);
      if (user) {
        pendingFavorites[key] = tombstone;
        save(pendingFavKey(), pendingFavorites);
        scheduleSyncFavorites();
      }
      notifyFavorites();
      return false;
    }

    const sourceDocument = wordEl.ownerDocument;
    const isHero = Boolean(wordEl.closest('.article-hero'));
    const articleEl = wordEl.closest('.article[data-article]');
    const articleId = articleEl?.dataset.article || '';
    const section = wordEl.closest('.part-section');
    const partId = isHero ? 'title' : (section?.id || 'part-1');
    const panel = wordEl.closest('.mode-panel');
    // Title words: part 'title' marks them; mode/paragraph stay within what the API accepts.
    const mode = isHero
      ? 'english'
      : wordEl.hasAttribute('data-study-block') || wordEl.closest('[data-study-block]')
      ? 'study'
      : panel?.dataset.panel === 'recall'
      ? (panel.classList.contains('weave-story') ? 'weave' : 'english')
      : (panel?.dataset.panel || 'weave');
    const paragraphEl = wordEl.closest('p[data-paragraph], [data-study-block]');
    const paragraphIdx = isHero ? 0 : Number(paragraphEl?.dataset.paragraph ?? paragraphEl?.dataset.studyBlock ?? 0);
    const scope = isHero ? (wordEl.closest('.article-hero') || sourceDocument) : (paragraphEl || panel || section || sourceDocument);
    const sameWords = [...scope.querySelectorAll('.vocab, .recall-blank')].filter(el => (el.dataset.term || '').trim().toLowerCase() === key);
    const occurrence = Math.max(0, sameWords.indexOf(wordEl));

    let sentence = sourceSentence ?? '';
    if (sourceSentence == null && !isHero) {
      if (panel?.dataset.panel === 'english') {
        const cand = extractSentence(paragraphEl, wordEl, term);
        if (cand && !/[\u4e00-\u9fa5]/.test(cand)) sentence = cand;
      } else if (section) {
        const engPanel = section.querySelector('[data-panel="english"]');
        if (engPanel) {
          // 1. Same paragraph index
          const engPara = engPanel.querySelector(`p[data-paragraph="${paragraphIdx}"]`);
          if (engPara) {
            const engWords = [...engPara.querySelectorAll('.vocab')].filter(el => (el.dataset.term || el.textContent || '').trim().toLowerCase() === key);
            const engWord = engWords[occurrence] || engWords[0];
            if (engWord) {
              const cand = extractSentence(engPara, engWord, term);
              if (cand && !/[\u4e00-\u9fa5]/.test(cand)) sentence = cand;
            }
          }
          // 2. Anywhere in section's English panel
          if (!sentence) {
            const allEngWords = [...engPanel.querySelectorAll('.vocab')].filter(el => (el.dataset.term || el.textContent || '').trim().toLowerCase() === key);
            const engWord = allEngWords[occurrence] || allEngWords[0];
            if (engWord) {
              const targetPara = engWord.closest('p[data-paragraph]');
              if (targetPara) {
                const cand = extractSentence(targetPara, engWord, term);
                if (cand && !/[\u4e00-\u9fa5]/.test(cand)) sentence = cand;
              }
            }
          }
          // 3. Search English text for term or stem/variant
          if (!sentence) {
            const paras = [...engPanel.querySelectorAll('p[data-paragraph]')];
            for (const p of paras) {
              const text = p.textContent || '';
              const lower = text.toLowerCase();
              let mIdx = lower.indexOf(key);
              let mLen = key.length;
              if (mIdx === -1 && key.length >= 4) {
                const stem = key.replace(/(ing|ed|es|s|ion|tion|able|ible)$/i, '');
                if (stem.length >= 3) {
                  const m = new RegExp(`\\b${escapeRegex(stem)}[a-z]*\\b`, 'i').exec(text);
                  if (m) { mIdx = m.index; mLen = m[0].length; }
                }
              }
              if (mIdx !== -1) {
                const cand = extractSentence(p, null, text.slice(mIdx, mIdx + mLen));
                if (cand && !/[\u4e00-\u9fa5]/.test(cand)) {
                  sentence = cand;
                  break;
                }
              }
            }
          }
          // 4. Positional fallback to English paragraph & sentence
          if (!sentence) {
            const paras = [...engPanel.querySelectorAll('p[data-paragraph]')];
            if (paras.length > 0) {
              const p = paras[Math.min(paragraphIdx, paras.length - 1)];
              const fullText = (p.textContent || '').trim();
              const sentMatches = fullText.match(/[^.!?]+[.!?]+(["'”’\s]|$)/g);
              if (sentMatches && sentMatches.length > 0) {
                const cand = sentMatches[0].trim();
                if (cand && !/[\u4e00-\u9fa5]/.test(cand)) sentence = cand;
              }
            }
          }
        }
      }
    }

    const titleH1 = articleEl?.querySelector('.article-hero h1');
    const h1Title = titleH1?.getAttribute('aria-label') || titleH1?.textContent?.trim();
    const docTitle = sourceDocument.title ? sourceDocument.title.split(' · ')[0].trim() : '';
    const normArticleId = String(articleId || '').trim();
    const padArticleId = normArticleId.padStart(2, '0');
    const knownTitle = ARTICLE_TITLES[normArticleId] || ARTICLE_TITLES[padArticleId];
    const title = (h1Title && !isPlaceholderTitle(h1Title)) ? h1Title :
                  (docTitle && !isPlaceholderTitle(docTitle)) ? docTitle :
                  (knownTitle || '');

    const entry = {
      term,
      definition: wordEl.dataset.definition || '',
      pronunciation: wordEl.dataset.pronunciation || '',
      pronunciationLabel: wordEl.dataset.pronunciationLabel || '',
      audio: wordEl.dataset.audio || '',
      article: articleId,
      title,
      part: partId,
      mode,
      paragraph: paragraphIdx,
      occurrence,
      sentence,
      addedAt: existing?.addedAt || now,
      updatedAt: now
    };

    favorites[key] = entry;
    save(favoritesKey(), favorites);
    if (user) {
      pendingFavorites[key] = entry;
      save(pendingFavKey(), pendingFavorites);
      scheduleSyncFavorites();
    }
    notifyFavorites();
    return true;
  }

  function removeFavorite(term) {
    if (!term) return;
    const key = term.trim().toLowerCase();
    const existing = favorites[key];
    if (!existing || existing.removed) return;
    const tombstone = { term: existing.term, removed: true, updatedAt: Date.now() };
    favorites[key] = tombstone;
    save(favoritesKey(), favorites);
    if (user) {
      pendingFavorites[key] = tombstone;
      save(pendingFavKey(), pendingFavorites);
      scheduleSyncFavorites();
    }
    notifyFavorites();
  }

  function restoreFavorite(entry) {
    if (!entry || !entry.term) return;
    const key = entry.term.trim().toLowerCase();
    const now = Date.now();
    const restored = {
      term: entry.term,
      definition: entry.definition || '',
      pronunciation: entry.pronunciation || '',
      pronunciationLabel: entry.pronunciationLabel || '',
      audio: entry.audio || '',
      article: entry.article,
      title: entry.title || '',
      part: entry.part || 'part-1',
      mode: entry.mode || 'english',
      paragraph: Number.isInteger(entry.paragraph) ? entry.paragraph : 0,
      occurrence: Number.isInteger(entry.occurrence) ? entry.occurrence : 0,
      sentence: entry.sentence || '',
      addedAt: Number.isFinite(entry.addedAt) ? entry.addedAt : now,
      updatedAt: now
    };
    favorites[key] = restored;
    save(favoritesKey(), favorites);
    if (user) {
      pendingFavorites[key] = restored;
      save(pendingFavKey(), pendingFavorites);
      scheduleSyncFavorites();
    }
    notifyFavorites();
  }

  function updateFavoriteSentence(term, sentence) {
    if (!term || !sentence) return;
    const key = term.trim().toLowerCase();
    const existing = favorites[key];
    // Display-only upgrade of an old mixed sentence: keep updatedAt and don't sync,
    // so it can never win over a newer change (e.g. a removal) from another device.
    if (existing && !existing.removed) {
      existing.sentence = sentence;
      save(favoritesKey(), favorites);
    }
  }

  function updateFavoriteTitle(term, title) {
    if (!term || !title) return;
    const key = term.trim().toLowerCase();
    const existing = favorites[key];
    if (existing && !existing.removed) {
      existing.title = title;
      save(favoritesKey(), favorites);
    }
  }

  function listFavorites() {
    return Object.values(favorites)
      .filter(entry => entry && !entry.removed)
      .sort((a, b) => (b.addedAt || b.updatedAt || 0) - (a.addedAt || a.updatedAt || 0));
  }

  function acceptCloudFavorites(cloud) {
    if (!cloud || typeof cloud !== 'object') return;
    let changed = false;
    for (const [key, cloudEntry] of Object.entries(cloud)) {
      if (!cloudEntry || typeof cloudEntry !== 'object') continue;
      const localEntry = favorites[key];
      if (!localEntry || cloudEntry.updatedAt > localEntry.updatedAt) {
        favorites[key] = cloudEntry;
        changed = true;
      }
    }
    if (changed) {
      save(favoritesKey(), favorites);
      notifyFavorites();
    }
  }

  function mergeGuestFavoritesOnLogin() {
    const guest = read('context-guest-favorites', {});
    const guestKeys = Object.keys(guest);
    if (guestKeys.length === 0) return;
    let changed = false;
    for (const [key, guestEntry] of Object.entries(guest)) {
      if (!guestEntry || typeof guestEntry !== 'object') continue;
      const current = favorites[key];
      if (!current || guestEntry.updatedAt > current.updatedAt) {
        favorites[key] = guestEntry;
        pendingFavorites[key] = guestEntry;
        changed = true;
      }
    }
    try { localStorage.removeItem('context-guest-favorites'); } catch {}
    try { localStorage.removeItem('context-pending-fav:guest'); } catch {}
    if (changed) {
      save(favoritesKey(), favorites);
      save(pendingFavKey(), pendingFavorites);
      notifyFavorites();
      scheduleSyncFavorites();
    }
  }

  function scheduleSyncFavorites() {
    if (!user) return;
    clearTimeout(favSyncTimer);
    favSyncTimer = setTimeout(() => { favSyncTimer = null; syncFavorites(); }, 1200);
  }

  async function syncFavorites(keepalive = false) {
    if (!user || !token) return;
    const syncingUser = user.id;
    const syncingToken = token;
    const pendingKeys = Object.keys(pendingFavorites);
    if (pendingKeys.length === 0) return;

    const batch = {};
    for (const k of pendingKeys) {
      if (Object.keys(batch).length >= 300) break;
      const test = { ...batch, [k]: pendingFavorites[k] };
      const bytes = new TextEncoder().encode(JSON.stringify({ favorites: test })).length;
      if (bytes > 23000 && Object.keys(batch).length > 0) break;
      batch[k] = pendingFavorites[k];
    }
    if (Object.keys(batch).length === 0) return;
    const discardSentEntries = () => {
      for (const [key, value] of Object.entries(batch)) {
        if (pendingFavorites[key] === value) delete pendingFavorites[key];
      }
      save(pendingFavKey(), pendingFavorites);
    };
    const sameSession = () => user?.id === syncingUser && token === syncingToken;

    try {
      const result = await api('favorites', { favorites: batch }, { keepalive });
      if (!sameSession()) return;
      if (result?.favorites) {
        acceptCloudFavorites(result.favorites);
        discardSentEntries();
        if (Object.keys(pendingFavorites).length > 0) {
          scheduleSyncFavorites();
        }
      }
    } catch (error) {
      // A rejected (malformed) batch would otherwise block every later sync.
      if (error?.status === 400 && sameSession()) discardSentEntries();
    }
  }

  function toggleFromRecord(record) {
    if (!record || !record.term) return false;
    const term = String(record.term).trim();
    if (!term) return false;
    const key = term.toLowerCase();
    const existing = favorites[key];
    const now = Date.now();
    if (existing && !existing.removed) {
      const tombstone = { term: existing.term, removed: true, updatedAt: now };
      favorites[key] = tombstone;
      save(favoritesKey(), favorites);
      if (user) {
        pendingFavorites[key] = tombstone;
        save(pendingFavKey(), pendingFavorites);
        scheduleSyncFavorites();
      }
      notifyFavorites();
      return false;
    }
    const artId = String(record.article || '').padStart(2, '0');
    const entry = {
      term,
      definition: record.definition || '',
      pronunciation: record.pronunciation || '',
      pronunciationLabel: record.pronunciationLabel || '',
      audio: record.audio || '',
      article: artId,
      title: record.title || ARTICLE_TITLES[artId] || '',
      part: record.part || 'part-1',
      mode: record.mode || 'english',
      paragraph: Number.isInteger(record.paragraph) ? record.paragraph : 0,
      occurrence: Number.isInteger(record.occurrence) ? record.occurrence : 0,
      sentence: record.sentence || '',
      addedAt: existing?.addedAt || now,
      updatedAt: now
    };
    favorites[key] = entry;
    save(favoritesKey(), favorites);
    if (user) {
      pendingFavorites[key] = entry;
      save(pendingFavKey(), pendingFavorites);
      scheduleSyncFavorites();
    }
    notifyFavorites();
    return true;
  }

  window.favorites = {
    get: (term) => (term ? favorites[term.trim().toLowerCase()] : null),
    isFavorited: (term) => {
      if (!term) return false;
      const f = favorites[term.trim().toLowerCase()];
      return Boolean(f && !f.removed);
    },
    toggleFromWord,
    toggleFromRecord,
    remove: removeFavorite,
    restore: restoreFavorite,
    undo: restoreFavorite,
    updateSentence: updateFavoriteSentence,
    updateTitle: updateFavoriteTitle,
    list: listFavorites,
    onChange: (fn) => { favListeners.add(fn); return () => favListeners.delete(fn); },
    sync: syncFavorites
  };
  notifyFavorites();
  function reloadFavorites() {
    favorites = read(favoritesKey(), {});
    notifyFavorites();
  }
  window.addEventListener('storage', event => {
    if (event.key === 'context-remembered-session') reconcileSession();
    if (event.key === readingKey()) refreshReading();
    if (event.key === favoritesKey()) reloadFavorites();
  });
  window.addEventListener('pageshow', event => {
    if (!event.persisted || !reconcileSession()) return;
    refreshReading();
    reloadFavorites();
  });

  const favRelativeHref = location.pathname.includes('/articles/') ? '../../favorites/index.html' :
    (location.pathname.includes('/sentences/') || location.pathname.includes('/favorites/')) ? '../favorites/index.html' :
    'favorites/index.html';
  $$('.account-fav-link').forEach(link => { if (!link.hasAttribute('href') || link.getAttribute('href') === '#') link.href = favRelativeHref; });
  let context = null, lastContext = null, referenceId = 0, conversation = [], aiBusy = false, pendingAction = null, chatCloseTimer;
  let opener = null, assistantOpener = null, aiController = null, contextVersion = 0;
  const reduceScroll = matchMedia("(prefers-reduced-motion: reduce)");
  let readingStarted = false, resumeTimer;
  const markReading = event => {
    if (!article || event.target.closest?.('dialog, .site-header, .reader-tools')) return;
    if (event.type === 'keydown' && !['ArrowDown','ArrowUp','PageDown','PageUp','Home','End',' '].includes(event.key)) return;
    readingStarted = true;
  };
  ['wheel','touchmove','pointerdown','keydown'].forEach(type => document.addEventListener(type, markReading, { passive: true }));
  const anchorsKey = () => `context-reading-anchors:${user?.id || 'guest'}`;
  function precisePosition(position) {
    const local = read(anchorsKey(), {})[article?.dataset.article];
    return local && local.updatedAt === position.updatedAt ? local : position;
  }
  function slideToPosition(position) {
    const target = window.readerPosition?.resolve(position);
    target?.scrollIntoView({block:'start', behavior:reduceScroll.matches ? 'instant' : 'smooth'});
  }
  function dismissResume() {
    clearTimeout(resumeTimer);
    const button = $('.resume-position');
    if (!button) return;
    button.classList.add('leaving');
    button.disabled = true;
    resumeTimer = setTimeout(() => button.remove(), reduceScroll.matches ? 0 : 650);
  }
  function offerResume() {
    if (!article || location.hash || explicitResume || isTitleJump || readingStarted || scrollY > 8) return;
    const position = state.progress?.[article.dataset.article];
    if (!position) return;
    const saved = precisePosition(position);
    const here = window.readerPosition?.capture();
    if (!window.readerPosition?.resolve(saved) ||
        (here?.part === saved.part && here.paragraph === saved.paragraph && here.studyBlock === saved.studyBlock)) return;
    clearTimeout(resumeTimer);
    $('.resume-position')?.remove();
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'resume-position';
    button.textContent = '回到上次阅读位置';
    button.addEventListener('click', () => { dismissResume(); slideToPosition(saved); });
    const expire = () => {
      if (button.disabled) return;
      clearTimeout(resumeTimer);
      resumeTimer = setTimeout(() => {
        if (!button.matches(':focus-visible') && !button.matches(':hover')) dismissResume();
      }, 5000);
    };
    button.addEventListener('blur', expire);
    button.addEventListener('pointerleave', expire);
    const hero = $('.article-hero');
    hero.append(button);
    // Keep the hint in the cover's lower margin unless the fold cuts it off.
    if (button.getBoundingClientRect().bottom > innerHeight - (innerWidth < 1024 ? 80 : 16)) {
      button.classList.add('short-screen');
    }
    expire();
  }
  window.addEventListener('pagehide', () => {
    clearTimeout(resumeTimer);
    $('.resume-position')?.remove();
  });
  const url = new URL(location.href);
  const legacyInvite = url.searchParams.has('invite');
  const invitationEmail = url.searchParams.get('email') || '';
  if (legacyInvite) {
    // Remove activation credentials before any subsequent navigation.
    url.searchParams.delete('invite'); url.searchParams.delete('email');
    history.replaceState(null, '', url.pathname + url.search + url.hash);
    registering = true; $('#auth-email').value = invitationEmail;
  }
  async function api(path, body, options = {}) {
    if (location.protocol === 'file:') throw new Error('请通过本地入口或网站地址打开，才能使用账号与 AI。');
    const { signal: externalSignal, authToken = token, ...fetchOptions } = options;
    const requestToken = authToken, controller = new AbortController();
    let timedOut = false;
    const onAbort = () => controller.abort();
    if (externalSignal?.aborted) controller.abort();
    else externalSignal?.addEventListener('abort', onAbort, { once: true });
    const timer = setTimeout(() => { timedOut = true; controller.abort(); }, path === 'ai' ? 45000 : 15000);
    try {
      const response = await fetch(`${base}/api/${path}`, {
        method: body === undefined ? 'GET' : 'POST',
        headers: { ...(body === undefined ? {} : { 'Content-Type': 'application/json' }), ...(requestToken ? { Authorization: `Bearer ${requestToken}` } : {}) },
        body: body === undefined ? undefined : JSON.stringify(body), cache: 'no-store', ...fetchOptions, signal: controller.signal
      });
      const data = await response.json().catch(() => null);
      if (!response.ok || !data) {
        if (response.status === 401 && !['login','register'].includes(path) && token && token === requestToken) { endLocalSession(); }
        const failure = new Error(data?.error || '账号服务暂时不可用，请稍后再试。'); failure.status = response.status; throw failure;
      }
      return data;
    } catch (error) {
      if (timedOut) throw new Error(path === 'ai' ? 'AI 回复超时，请重试。' : '账号连接超时，请检查网络后重试。');
      if (error.name === 'AbortError') throw error;
      if (error instanceof TypeError) throw new Error(path === 'ai' ? 'AI 连接失败，请检查网络后重试。' : '账号连接失败，请检查网络后重试。');
      throw error;
    } finally { clearTimeout(timer); externalSignal?.removeEventListener('abort', onAbort); }
  }
  function setSession(nextToken, nextUser, remember = rememberSession, expiresAt = sessionExpiresAt) {
    token = nextToken; user = nextUser ? {id:nextUser.email, ...nextUser} : null;
    if (!token || user) { restoringSession = false; sessionUnavailable = false; }
    rememberSession = !!token && remember; sessionExpiresAt = token ? expiresAt : 0;
    try {
      if (rememberSession) { localStorage.setItem('context-remembered-session', JSON.stringify({ token, expiresAt: sessionExpiresAt })); sessionStorage.removeItem('context-session'); }
      else { localStorage.removeItem('context-remembered-session'); if (token) sessionStorage.setItem('context-session', token); else sessionStorage.removeItem('context-session'); }
    } catch {}
  }
  function status(selector, text, error = false) { const el = $(selector); el.textContent = text; el.classList.toggle('is-error', error); }
  const openAccountPopover = window.bindHeaderPopover(account, '.account-open', false);
  const signedView = $('.signed-in-view');
  const accountHead = document.createElement('div'); accountHead.className = 'account-heading';
  accountHead.append(signedView.querySelector('h2'), signedView.querySelector('.sync-status'));
  const identity = document.createElement('div'); identity.className = 'account-identity';
  identity.append(signedView.querySelector('.account-email'), signedView.querySelector('.account-permission'));
  const actions = document.createElement('div'); actions.className = 'account-actions';
  const savedWords = signedView.querySelector('.account-fav-link');
  const signout = signedView.querySelector('.account-logout');
  signout.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10 4H5v16h5M10 12h11m-4-4 4 4-4 4"/></svg><span>退出登录</span>';
  actions.append(savedWords, signout);
  signedView.querySelector('.account-detail')?.remove();
  signedView.querySelector('.account-nav')?.remove();
  signedView.append(accountHead, identity, actions);
  signedView.querySelector('h2').textContent = '我的账户';
  function showDialog(dialog, trigger) {
    if (dialog === account) opener = trigger || document.activeElement; else assistantOpener = trigger || document.activeElement;
    if (dialog === account) {
      if (!openAccountPopover(trigger)) return;
    } else if (!dialog.open) dialog.showModal();
    dialog.dispatchEvent(new Event('overlay-open'));
    const heading = dialog.querySelector('.signed-in-view:not([hidden]) h2, .auth-view:not([hidden]) h2') || dialog.querySelector('h2');
    heading?.focus({ preventScroll: true });
    if (dialog === account && !dialog.querySelector('.ov-close')) {
      const closeButton = document.createElement('button');
      closeButton.type = 'button';
      closeButton.className = 'ov-close';
      closeButton.setAttribute('aria-label', '关闭账号面板');
      closeButton.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
      closeButton.addEventListener('click', () => window.closeOverlay(account));
      dialog.prepend(closeButton);
    }
  }
  account.addEventListener('click', event => {
    if (event.target.closest('.ov-close, .service-close')) window.closeOverlay(account);
  });
  function configureAuth() {
    $('#account-title').textContent = registering ? '注册' : '登录';
    $('.auth-submit').textContent = registering ? '创建账号' : '登录';
    $('.account-switch > span').textContent = registering ? '已有账号？' : '首次使用？';
    $('.auth-switch').textContent = registering ? '登录' : '注册';
    $('#auth-password').autocomplete = registering ? 'new-password' : 'current-password';
    $('#auth-password').placeholder = registering ? '至少 12 位，可使用长句子' : '输入密码';
    $('#auth-password').minLength = registering ? 12 : 1;

    $('#auth-email').readOnly = false;
  }
  configureAuth();
  $$('.account-open').forEach(button => button.addEventListener('click', () => { if (sessionUnavailable) restoreSession(); else showDialog(account, button); }));
  $('.auth-switch').addEventListener('click', () => { registering = !registering; configureAuth(); status('.auth-status', ''); $$('.auth-field-error').forEach(note => { note.hidden = true; note.textContent = ''; }); $$('#auth-form input').forEach(input => { input.removeAttribute('aria-invalid'); input.classList.remove('is-invalid'); }); });
  // Inline Chinese validation; native bubbles stay disabled via `novalidate` on every form.
  const errorHost = input => input.closest('.auth-password-row, .auth-field-wrap') || input.parentElement;
  const fieldError = (input, message) => {
    const host = errorHost(input);
    let note = host.querySelector(':scope > .auth-field-error');
    if (!note) { note = document.createElement('p'); note.className = 'auth-field-error'; note.id = `${input.id}-error`; host.append(note); }
    input.setAttribute('aria-invalid', message ? 'true' : 'false');
    if (message) input.setAttribute('aria-describedby', note.id); else input.removeAttribute('aria-describedby');
    note.textContent = message || '';
    note.hidden = !message;
    input.classList.toggle('is-invalid', !!message);
    return !message;
  };
  const validateEmail = () => {
    const input = $('#auth-email');
    const value = input.value.trim();
    if (!value) return fieldError(input, '请输入邮箱');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) return fieldError(input, '邮箱格式不正确');
    return fieldError(input, '');
  };
  const validatePassword = () => {
    const input = $('#auth-password');
    const min = Number(input.minLength) > 1 ? Number(input.minLength) : 0;
    if (!input.value) return fieldError(input, '请输入密码');
    if (min && input.value.length < min) return fieldError(input, `密码至少 ${min} 位`);
    return fieldError(input, '');
  };
  // Editing a field clears its own error; the next submit validates again.
  ['#auth-email', '#auth-password'].forEach(selector => {
    $(selector).addEventListener('input', () => {
      const input = $(selector);
      if (input.getAttribute('aria-invalid') === 'true') fieldError(input, '');
      status('.auth-status', '');
    });
  });
  $('#auth-form').addEventListener('submit', async event => {
    event.preventDefault(); if (busy) return;
    const emailOk = validateEmail();
    const passwordOk = validatePassword();
    if (!emailOk || !passwordOk) {
      (emailOk ? $('#auth-password') : $('#auth-email')).focus({ preventScroll: true });
      return;
    }
    busy = true;
    $('#auth-form').setAttribute('aria-busy', 'true');
    $('.auth-submit').disabled = $('.auth-switch').disabled = true;
    status('.auth-status', registering ? '正在创建账号…' : '正在登录…');
    try {
      const result = await api(registering ? 'register' : 'login', { email: $('#auth-email').value.trim(), password: $('#auth-password').value, remember: $('#auth-remember').checked });
      setSession(result.token, result.user, $('#auth-remember').checked, result.expiresAt);
      favorites = read(favoritesKey(), {});
      pendingFavorites = read(pendingFavKey(), {});
      restoreChat(); $('#auth-password').value = '';
      notifyFavorites();
      await acceptCloudState(result.state);
      if (result.favorites) acceptCloudFavorites(result.favorites);
      mergeGuestFavoritesOnLogin();
      updateAccount(); status('.auth-status', ''); window.closeOverlay(account);
      updateGate(); if (pendingAction) { const action = pendingAction; pendingAction = null; sendMessage(action); }
    } catch (error) { status('.auth-status', error.message, true); }
    finally {
      busy = false;
      $('#auth-form').removeAttribute('aria-busy');
      $('.auth-submit').disabled = $('.auth-switch').disabled = false;
    }
  });
  function endLocalSession() {
    clearTimeout(syncTimer); syncTimer = null; syncedVersion++;
    clearTimeout(favSyncTimer); favSyncTimer = null;
    dismissResume();
    setSession('', null); resetChat();
    state = read('context-guest-reading', { progress: {}, preferences: null, lastArticle: null });
    favorites = read('context-guest-favorites', {});
    pendingFavorites = read('context-pending-fav:guest', {});
    notifyFavorites();
    updateAccount();
  }
  // A restored document still holds the credentials it had before navigation.
  function reconcileSession() {
    const current = storedSession();
    if (current.token === token) return true;
    if (!current.token) {
      endLocalSession();
      return true;
    }
    // Reinitialize all user-scoped data without deleting the new login.
    token = '';
    user = null;
    switchingAccount = true;
    updateAccount();
    location.reload();
    return false;
  }
  $('.account-logout').addEventListener('click', () => {
    recordPosition();
    const previousToken = token;
    // Revoke remotely in the background; leaving this device never waits on the network.
    endLocalSession(); window.closeOverlay(account);
    if (previousToken) {
      api('logout', {}, { authToken: previousToken, keepalive:true }).catch(() => {});
      unifiedAuth?.signOut();
    }
  });
  function updateAccount() {
    $('.auth-view').hidden = !!user; $('.signed-in-view').hidden = !user; account.setAttribute('aria-labelledby', user ? 'signed-account-title' : 'account-title');
    $('.account-email').textContent = user?.email || '';
    $('.account-permission').hidden = !user?.admin;
    $('.account-permission').textContent = user?.admin ? '管理员' : '';
    $$('.account-open').forEach(button => {
      button.disabled = restoringSession;
      button.classList.toggle('is-unavailable', sessionUnavailable);
      button.setAttribute('aria-busy', String(restoringSession));
      button.setAttribute('aria-label', restoringSession ? '正在验证登录状态' : sessionUnavailable ? '重试账号连接' : user ? '你的账号与同步状态' : '注册或登录');
      button.querySelector('.account-label').textContent = restoringSession ? '验证中…' : sessionUnavailable ? '重试连接' : user ? '账号' : '登录';
      if (sessionUnavailable) button.title = '账号连接暂时不可用，点击重试';
      else button.removeAttribute('title');
    });
    setSyncStatus(restoringSession ? '正在验证登录状态' : sessionUnavailable ? '账号连接暂时不可用' : user ? '已同步' : '登录后同步阅读设置'); updateContinue(); updateGate();
  }
  function setSyncStatus(text) { $$('.sync-status').forEach(el => { el.textContent = text; el.classList.toggle('is-synced', text === '已同步'); }); }
  function applyPreferences(preferences) {
    if (!preferences) return;
    if (["light", "dark", "system"].includes(preferences.theme)) window.applyReaderTheme(preferences.theme, { persist: false });
    window.applyReadingSize(preferences.size, preferences.sizeOffset);
    try { localStorage.setItem('context-theme', preferences.theme); } catch {}
  }
  function mergeReading(base, incoming) {
    const progress = { ...base?.progress };
    for (const [id, position] of Object.entries(incoming?.progress || {})) {
      if (!progress[id] || position.updatedAt > progress[id].updatedAt) progress[id] = position;
    }
    let preferences = base?.preferences || null;
    if (incoming?.preferences && (!preferences || incoming.preferences.updatedAt > preferences.updatedAt)) {
      preferences = incoming.preferences;
    }
    let lastArticle = base?.lastArticle || incoming?.lastArticle || null;
    for (const [id, position] of Object.entries(progress)) {
      if (!progress[lastArticle] || position.updatedAt > progress[lastArticle].updatedAt) lastArticle = id;
    }
    return { progress, preferences, lastArticle };
  }
  function refreshReading() {
    state = mergeReading(state, read(readingKey(), null));
    updateContinue();
  }
  async function acceptCloudState(cloud) {
    state = mergeReading(cloud, read(readingKey(), null));
    if (!cloud?.preferences && !Object.keys(state.progress).length) {
      const guest = read('context-guest-reading', null);
      if (guest) state = { ...guest, preferences: state.preferences || guest.preferences };
    }
    applyPreferences(state.preferences); persist(); updateContinue();
    if (article) {
      await document.fonts.ready;
      offerResume();
    }
  }
  function persist() {
    if (switchingAccount) return;
    // Storage events can arrive after this write, especially on a cached page.
    const key = readingKey();
    state = mergeReading(state, read(key, null));
    save(key, state);
  }
  function updateContinue() {
    updateArchiveProgress();
    const el = $('.continue-reading'); if (!el) return;
    const id = state.lastArticle, progress = state.progress?.[id]; el.replaceChildren();
    if (!id || !progress) { el.hidden = true; return; }
    const target = new URL(`articles/${id}/index.html`, siteRoot);
    // A fragment would make the browser jump before the chapter transition finishes.
    target.searchParams.set('resume', progress.part);
    // A paragraph query is restored after reading mode has initialized.
    target.searchParams.set('paragraph', String(progress.paragraph));
    const localAnchor = read(anchorsKey(), {})[id];
    if (localAnchor?.updatedAt === progress.updatedAt && Number.isInteger(localAnchor.studyBlock)) target.searchParams.set('study', String(localAnchor.studyBlock));
    el.href = target.href; el.hidden = false;
    const small = document.createElement('small'); small.textContent = '继续阅读';
    el.append(small, `第${Number(id)}幕 · Part ${progress.part.replace('part-', '').padStart(2,'0')}`);
  }
  function updateArchiveProgress() {
    const rows = $$('.home-frame .article-row');
    if (!rows.length) return;
    const lastId = state.lastArticle ? String(state.lastArticle).padStart(2, '0') : '';
    rows.forEach(row => {
      const m = (row.getAttribute('href') || '').match(/articles\/(\d{2})\//);
      if (!m) return;
      const num = m[1];
      const prog = state.progress?.[num] || state.progress?.[String(Number(num))];
      const isLast = Boolean(lastId && num === lastId && prog);
      row.classList.toggle('is-visited', Boolean(prog));
      row.classList.toggle('is-last-read', isLast);
      const sub = row.querySelector('.article-sub');
      if (!sub) return;
      let tag = sub.querySelector('.article-progress-tag');
      if (!prog) {
        tag?.remove();
        return;
      }
      if (!tag) {
        tag = document.createElement('span');
        tag.className = 'article-progress-tag';
        sub.append(tag);
      }
      const partNum = prog.part ? String(prog.part).replace('part-', '') : '1';
      tag.textContent = isLast ? `上次读到 Part ${partNum}` : `读过 · Part ${partNum}`;
    });
    window.dispatchEvent(new CustomEvent('ce:archive-progress'));
  }
  function currentParagraph() {
    const line = $('.site-header').getBoundingClientRect().bottom + 28;
    const paragraphs = $$('.article-content .mode-panel:not([hidden]) p[data-paragraph]');
    let found = paragraphs[0];
    for (const p of paragraphs) { if (p.getBoundingClientRect().top <= line + 4) found = p; else break; }
    return found;
  }
  function recordPosition() {
    if (!article || switchingAccount || html.classList.contains('chat-lock')) return;
    // Opening or leaving the cover must not replace an existing bookmark with paragraph zero.
    if (scrollY < 8 || $('.part-section')?.getBoundingClientRect().top > innerHeight * .55) return;
    const position = window.readerPosition?.capture(); if (!position) return;
    const id = article.dataset.article, anchors = read(anchorsKey(), {}), old = anchors[id];
    if (old?.part === position.part && old?.paragraph === position.paragraph && old?.mode === position.mode && old?.studyBlock === position.studyBlock) return;
    const updatedAt = Date.now(); anchors[id] = { ...position, updatedAt }; save(anchorsKey(), anchors);
    state.progress[id] = { part: position.part, paragraph: position.paragraph, updatedAt };
    state.lastArticle = id; persist(); updateContinue(); scheduleSync();
  }
  function scheduleSync() { if (!user) return; setSyncStatus('等待同步'); clearTimeout(syncTimer); syncTimer = setTimeout(() => { syncTimer = null; sync(); }, 1200); }
  async function sync(keepalive = false) {
    if (!user || !token) return; const owner = user.id, syncToken = token, version = ++syncedVersion;
    try {
      setSyncStatus('正在同步');
      const result = await api('state', state, { keepalive });
      if (version !== syncedVersion || user?.id !== owner || token !== syncToken) return;
      state = mergeReading(result.state, state);
      persist(); updateContinue();
      setSyncStatus(syncTimer ? '等待同步' : '已同步');
    }
    catch { if (version === syncedVersion && token === syncToken) setSyncStatus('等待同步，联网后重试'); }
  }
  // Only font size and theme preference are synchronized; existing modes stay local.
  new MutationObserver(() => {
    const nextTheme = html.dataset.themeMode || html.dataset.theme || 'system';
    const nextSize = html.dataset.readingSize || 'normal';
    const sizeOffset = Number(html.dataset.sizeOffset);
    const previousOffset = state.preferences?.sizeOffset ?? ({small:-2, normal:0, large:2})[state.preferences?.size];
    if (state.preferences?.theme === nextTheme && state.preferences?.size === nextSize && previousOffset === sizeOffset) return;
    state.preferences = { theme: nextTheme, size: nextSize, sizeOffset, updatedAt: Date.now() };
    persist();
    scheduleSync();
  }).observe(html, { attributes: true, attributeFilter: ['data-theme-mode', 'data-reading-size', 'data-size-offset'] });
  window.addEventListener('scroll', () => { if (!scrollTimer) scrollTimer = setTimeout(() => { scrollTimer = null; recordPosition(); }, 600); }, { passive: true });
  window.addEventListener('online', () => { if (user) { sync(); syncFavorites(); } });
  document.addEventListener('visibilitychange', () => { if (document.hidden) { recordPosition(); clearTimeout(syncTimer); sync(true); syncFavorites(true); } });
  window.addEventListener('pagehide', () => { recordPosition(); clearTimeout(syncTimer); sync(true); syncFavorites(true); });
  const partQuery = url.searchParams.get('part');
  const isTitleJump = partQuery === 'title' || location.hash === '#title';
  const paragraphQuery = Number(url.searchParams.get('paragraph'));
  const explicitResume = url.searchParams.get('resume');
  if (article && !location.hash && /^part-\d+$/.test(explicitResume) && Number.isInteger(paragraphQuery)) {
    const position = {part:explicitResume, paragraph:paragraphQuery};
    if (url.searchParams.has('study')) position.studyBlock = Number(url.searchParams.get('study'));
    for (const key of ['resume','paragraph','study']) url.searchParams.delete(key);
    history.replaceState(history.state, '', url);
    window.addEventListener('pageshow', async () => {
      await document.fonts.ready;
      await document.activeViewTransition?.finished;
      if (!readingStarted) slideToPosition(position);
    }, {once:true});
  }
  if ((isTitleJump || (url.searchParams.has('paragraph') && location.hash && Number.isInteger(paragraphQuery))) && !readingStarted) document.fonts.ready.then(() => {
    if (readingStarted) return;
    if (isTitleJump) {
      const wordQuery = url.searchParams.get('word');
      const hero = document.querySelector('.article-hero');
      let targetWord = null;
      if (wordQuery && hero) {
        const vocabs = [...hero.querySelectorAll('.vocab')].filter(el => (el.dataset.term || '').trim().toLowerCase() === wordQuery.trim().toLowerCase());
        targetWord = vocabs[0];
      }
      if (targetWord) {
        targetWord.scrollIntoView({ block: 'center', behavior: 'instant' });
        if (window.highlightJumpTarget) window.highlightJumpTarget(targetWord);
        else {
          targetWord.classList.add('is-jump-highlight');
          setTimeout(() => targetWord.classList.remove('is-jump-highlight'), 2400);
        }
        return;
      }
      if (hero) {
        hero.scrollIntoView({ block: 'start', behavior: 'instant' });
      }
      return;
    }
    const part = document.getElementById(location.hash.slice(1));
    const wordQuery = url.searchParams.get('word');
    if (wordQuery) {
      const modeQuery = url.searchParams.get('mode');
      const panel = part?.querySelector(`[data-panel="${modeQuery}"]`) || part?.querySelector('[data-panel]:not([hidden])') || part;
      const targetPara = panel?.querySelector(`[data-paragraph="${paragraphQuery}"]`);
      const occIdx = Number(url.searchParams.get('occ') || 0);
      const scope = targetPara || panel || part || document;
      const vocabs = [...scope.querySelectorAll('.vocab, .recall-blank')].filter(el => (el.dataset.term || '').trim().toLowerCase() === wordQuery.trim().toLowerCase());
      const targetWord = vocabs[occIdx] || vocabs[0];
      if (targetWord) {
        targetWord.scrollIntoView({ block: 'center', behavior: 'instant' });
        if (window.highlightJumpTarget) window.highlightJumpTarget(targetWord);
        else {
          targetWord.classList.add('is-jump-highlight');
          setTimeout(() => targetWord.classList.remove('is-jump-highlight'), 2400);
        }
        return;
      }
    }
    const study = Number(url.searchParams.get('study'));
    const target = url.searchParams.has('study') && Number.isInteger(study) ? part?.querySelector(`[data-study-block="${study}"]`) : part?.querySelector(`[data-panel]:not([hidden]) [data-paragraph="${paragraphQuery}"]`);
    (target || part)?.scrollIntoView({ block: 'start', behavior: 'instant' });
  });
  function clearHighlight() { window.CSS?.highlights?.delete('reader-selection'); $$('.is-ai-context').forEach(el => el.classList.remove('is-ai-context')); }
  function highlightContext() {
    clearHighlight();
    if (innerWidth < 1024 || !context?.element?.isConnected) return;
    if (window.CSS?.highlights && window.Highlight && context.range) CSS.highlights.set('reader-selection',new Highlight(context.range));
    else context.element.classList.add('is-ai-context');
  }
  function updateGate() {
    if (!assistant) return;
    $('.assistant-gate').hidden = !!user;
    $('.assistant-gate-text').textContent = restoringSession ? '正在验证登录状态…' : sessionUnavailable ? '账号连接暂时不可用。' : '登录后使用 AI 助手';
    $('.assistant-login').hidden = restoringSession; $('.assistant-login').textContent = sessionUnavailable ? '重试' : '登录'; $('.assistant-panel')?.classList.toggle('is-guest', !user);
    const send = $('.chat-send');
    send.disabled = restoringSession || (!aiBusy && !$('#assistant-question').value.trim());
    const switching = send.classList.contains('is-stopping') !== aiBusy;
    send.type = aiBusy ? 'button' : 'submit'; send.classList.toggle('is-stopping', aiBusy);
    send.classList.toggle('is-switching', switching);
    send.setAttribute('aria-label', aiBusy ? '停止回答' : '发送问题');
    if (switching || !send.querySelector('svg')) send.innerHTML = aiBusy ? '<svg viewBox="0 0 20 20" aria-hidden="true"><rect x="5" y="5" width="10" height="10" rx="2"/></svg><span>停止</span>' : '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M10 15V5M5.5 9.5 10 5l4.5 4.5"/></svg>';
    $$('[data-chat-action]').forEach(button => button.disabled = restoringSession || aiBusy);
  }
  // The desktop tab and panel share one reversible timeline. Only the mask
  // changes size, so text and the chapter photo keep their proportions.
  const railMotion = matchMedia('(min-width:1024px) and (prefers-reduced-motion:no-preference)');
  let railAnimations = [];
  function moveChatRail(onClosed) {
    const tab = $('.site-header .assistant-open');
    const reversingAtStart = onClosed && railAnimations.length && !railAnimations[0].currentTime;
    if (!railMotion.matches || !tab || !assistant.animate || reversingAtStart) {
      for (const animation of railAnimations) animation.cancel();
      railAnimations = [];
      onClosed?.();
      return;
    }
    if (!railAnimations.length) {
      const panel = assistant.getBoundingClientRect(), origin = tab.getBoundingClientRect();
      const top = Math.max(0, origin.top - panel.top);
      const bottom = Math.max(0, panel.bottom - origin.bottom);
      const start = `inset(${top}px 0px ${bottom}px ${panel.width - origin.width}px round 4px)`;
      const dx = origin.right - panel.right;
      const timing = {duration:420, fill:'both'};
      const reveal = assistant.animate([
        {clipPath:start, transform:`translateX(${dx}px)`, easing:'cubic-bezier(.28,.66,.22,1)'},
        {clipPath:'inset(-32px round 8px)', transform:'translateX(0px)'}
      ], timing);
      const surface = assistant.animate([
        {opacity:0}, {opacity:1,offset:.32}, {opacity:1}
      ], timing);
      const button = tab.animate([
        {visibility:'visible',opacity:1},
        {visibility:'hidden',opacity:0,offset:.22},
        {visibility:'hidden',opacity:0}
      ], timing);
      railAnimations = [reveal, surface, button];
      for (const child of assistant.querySelectorAll('.assistant-head,.chat-scroll,.chat-footer')) {
        const delay = child.matches('.chat-scroll') ? .25 : .36;
        railAnimations.push(child.animate([
          {opacity:0,transform:'translateX(12px)'},
          {opacity:0,transform:'translateX(12px)',offset:delay,easing:'cubic-bezier(.2,.7,.2,1)'},
          {opacity:1,transform:'translateX(0px)'}
        ], timing));
      }
    }
    const [reveal] = railAnimations;
    reveal.onfinish = () => {
      if (reveal !== railAnimations[0]) return;
      for (const animation of railAnimations) animation.cancel();
      railAnimations = [];
      onClosed?.();
    };
    for (const animation of railAnimations) {
      animation.playbackRate = onClosed ? -1.35 : 1;
      animation.play();
    }
  }
  railMotion.addEventListener('change', () => {
    for (const animation of railAnimations) animation.finish();
  });
  function openChat(trigger) {
    if (!assistant) return;
    // The word card never stacks over the AI panel.
    window.closeWordPopover?.();
    if (!aiBusy && chatExpiresAt && chatExpiresAt <= Date.now()) { restoredOwner = null; restoreChat(); }
    if (innerWidth < 1024) {
      // The quote owns a cloned Range. Release the browser's handles and
      // selection toolbar before the sheet covers the article.
      const selection = window.getSelection();
      if (selection?.rangeCount && article.contains(selection.getRangeAt(0).startContainer)) {
        selection.removeAllRanges();
      }
      selectionButton.hidden = true;
      selectionContext = null;
    }
    assistantOpener = trigger || $('.assistant-open');
    const entering = !assistant.open || assistant.classList.contains('closing');
    clearTimeout(chatCloseTimer); assistant.classList.remove('closing');
    assistant.hidden = false; html.classList.add('chat-open');
    // Desktop keeps the article interactive. The phone layout isolates it below.
    if (!assistant.open) assistant.show();
    sizeChatViewport();
    $$('.assistant-open').forEach(button => button.setAttribute('aria-expanded', 'true'));
    if (entering && innerWidth >= 1024) moveChatRail();
    highlightContext();
    requestAnimationFrame(() => {
      if (assistant.hidden || account.open) return;
      $(innerWidth < 1024 || !user ? '#assistant-title' : '#assistant-question').focus({preventScroll:true});
    });
    updateGate();
  }
  // Keep the composer in the visible area above the mobile keyboard.
  function sizeChatViewport() {
    if (!assistant || assistant.hidden) return;
    const viewport = window.visualViewport;
    const height = viewport?.height || innerHeight, top = viewport?.offsetTop || 0;
    assistant.style.setProperty('--reader-viewport-height', `${height}px`);
    assistant.style.setProperty('--reader-viewport-bottom', `${Math.max(0, innerHeight - top - height)}px`);
    assistant.classList.toggle('chat-compact', innerWidth < 1024 && height < 500);
    lockChatScroll();
  }
  // QA-05: on phones the open AI panel locks the page scroll (same as the library drawer), restoring scrollY on close.
  let chatLockY = null;
  function lockChatScroll() {
    const want = !!assistant && !assistant.hidden && innerWidth < 1024;
    if (want && chatLockY === null) {
      if (scrollTimer) recordPosition();
      chatLockY = window.scrollY;
      html.classList.add('chat-lock');
      assistant.setAttribute('aria-modal', 'true');
      if (!account.open && !assistant.contains(document.activeElement)) {
        $('#assistant-title').focus({preventScroll:true});
      }
    }
    else if (!want && chatLockY !== null) unlockChatScroll();
  }
  function unlockChatScroll() {
    if (chatLockY === null) return;
    const y = chatLockY; chatLockY = null; html.classList.remove('chat-lock');
    assistant.removeAttribute('aria-modal');
    if (Math.abs(window.scrollY - y) > 1) window.scrollTo({ top: y, behavior: 'instant' });
  }
  function closeChat(afterClose) {
    if (!assistant || assistant.hidden || assistant.classList.contains('closing')) return;
    const finish = () => {
      assistant.close(); assistant.hidden = true; assistant.classList.remove('closing'); html.classList.remove('chat-open'); unlockChatScroll();
      $$('.assistant-open').forEach(button => button.setAttribute('aria-expanded', 'false')); clearHighlight();
      requestAnimationFrame(() => {
        ($$('.assistant-open').find(button => button.getClientRects().length))?.focus({preventScroll:true});
        if (typeof afterClose === 'function') afterClose();
      });
    };
    if (innerWidth >= 1024) {
      assistant.classList.add('closing');
      moveChatRail(finish);
    }
    else if (matchMedia('(prefers-reduced-motion: reduce)').matches) finish();
    else {
      assistant.classList.add('closing');
      const raw = getComputedStyle(assistant).animationDuration.split(',')[0].trim();
      const ms = raw.endsWith('ms') ? parseFloat(raw) : parseFloat(raw) * 1000;
      let done = false;
      const once = () => { if (done) return; done = true; assistant.removeEventListener('animationend', onEnd); finish(); };
      const onEnd = event => { if (event.target === assistant) once(); };
      assistant.addEventListener('animationend', onEnd);
      chatCloseTimer = setTimeout(once, (Number.isFinite(ms) ? ms : 0) + 80);
    }
  }
  function setContext(paragraph, selection, range, fullRange) {
    const section = paragraph.closest('.part-section');
    const panel=paragraph.closest('.mode-panel');
    const mode=paragraph.hasAttribute('data-study-block')?'study':panel.dataset.panel==='recall'?(panel.classList.contains('weave-story')?'weave':'english'):panel.dataset.panel;
    const canonicalText=node=>{ const clone=node.cloneNode(true); clone.querySelectorAll?.('.recall-blank').forEach(blank=>blank.replaceWith(document.createTextNode(blank.dataset.term))); return clone.textContent; };
    const fullText=canonicalText(paragraph);
    const offsetAt=(container,offset,end)=>{
      const prefix=document.createRange(); prefix.selectNodeContents(paragraph);
      const element=container.nodeType===1?container:container.parentElement;
      const blank=element.closest('.recall-blank');
      if(blank) { if(end)prefix.setEndAfter(blank); else prefix.setEndBefore(blank); }
      else prefix.setEnd(container,offset);
      return canonicalText(prefix.cloneContents()).length;
    };
    let start=range?offsetAt(range.startContainer,range.startOffset,false):0,end=range?offsetAt(range.endContainer,range.endOffset,true):fullText.length;
    while(start<end&&/\s/.test(fullText[start]))start++;
    while(end>start&&/\s/.test(fullText[end-1]))end--;
    context = { id:++referenceId, article: article.dataset.article, part: section.id, paragraph: Number(mode==='study'?paragraph.dataset.studyBlock:paragraph.dataset.paragraph), selection: selection.trim().slice(0,1500), sourceSelection:fullRange?selection.trim().slice(0,1500):fullText.slice(start,end), ...(fullRange?{}:{reference:{mode,start,end}}), element: paragraph, range: (fullRange||range)?.cloneRange() };
    $('.context-return').setAttribute('aria-label', `回到第 ${context.part.replace('part-', '')} 节选中原文：${context.selection}`);
    $('.context-return').title = context.selection;
    $('.context-quote').textContent = context.selection; $('.chat-reference').hidden = false; $('.context-return').disabled = false; $('.context-clear').hidden = false;
    buildSuggestions();
    highlightContext();
  }
  function clearContext() {
    context = null; clearHighlight();
    const selection=window.getSelection();
    if (selection?.rangeCount && article?.contains(selection.getRangeAt(0).startContainer)) selection.removeAllRanges();
    lastContext = null;
    buildSuggestions();
    if (assistant) { $('.chat-reference').hidden = false; $('.context-quote').textContent = '整篇文章'; $('.context-return').disabled = true; $('.context-return').removeAttribute('title'); $('.context-return').setAttribute('aria-label', '当前提问范围：整篇文章'); $('.context-clear').hidden = true; }
  }
  const chatStorage = 'context-article-chats-v1';
  const chatLifetime = 86400000;
  let restoredOwner = null, chatExpiresAt = 0;
  function cachedChats() {
    const entries = read(chatStorage, []);
    return (Array.isArray(entries) ? entries : []).filter(entry => entry && typeof entry.owner === 'string' && typeof entry.article === 'string' && Number.isFinite(entry.updatedAt) && entry.updatedAt + chatLifetime > Date.now() && Array.isArray(entry.messages));
  }
  function persistChat() {
    if (!user || !article) return;
    const entries = cachedChats().filter(entry => entry.owner !== user.id || entry.article !== article.dataset.article);
    chatExpiresAt = conversation.length ? Date.now() + chatLifetime : 0;
    if (conversation.length) entries.unshift({owner:user.id, article:article.dataset.article, updatedAt:Date.now(), messages:conversation.slice(-30), lastContext});
    save(chatStorage, entries.sort((a,b)=>b.updatedAt-a.updatedAt).slice(0,10));
  }
  function restoreChat() {
    if (!assistant || !user || restoredOwner === user.id) return;
    restoredOwner = user.id;
    const entries = cachedChats(); save(chatStorage, entries.slice(0,10));
    const cached = entries.find(entry => entry.owner === user.id && entry.article === article.dataset.article);
    chatExpiresAt = cached ? cached.updatedAt + chatLifetime : 0;
    conversation = (cached?.messages || []).filter(entry => ['user','assistant'].includes(entry.role) && typeof entry.content === 'string' && entry.content.length <= 12000 && (!entry.quiz || Array.isArray(entry.quiz) && entry.quiz.length === 3 && entry.quiz.every(q => q && typeof q.question === 'string' && typeof q.explanation === 'string' && Array.isArray(q.options) && q.options.length === 4 && q.options.every(o => typeof o === 'string') && Number.isInteger(q.answer) && q.answer >= 0 && q.answer < 4))).slice(-30);
    lastContext = cached?.lastContext || null;
    if (lastContext) {
      $('.chat-reference').hidden=false; $('.context-quote').textContent=lastContext.selection || '已选原文'; $('.context-clear').hidden=false;
      const section=document.getElementById(lastContext.part);
      const panel=lastContext.reference?.mode==='study'?section:section?.querySelector(`[data-panel="${lastContext.reference?.mode==='english'?'english':'weave'}"]`);
      const element=panel?.querySelector(lastContext.reference?.mode==='study'?`[data-study-block="${lastContext.paragraph}"]`:`[data-paragraph="${lastContext.paragraph}"]`);
      context={...lastContext,element}; $('.context-return').disabled=!element;
      buildSuggestions();
    } else clearContext();
    $('.chat-messages').replaceChildren(); $('.chat-empty').hidden = conversation.length > 0;
    for (const entry of conversation) {
      if (entry.inline) continue;
      const node = addMessage(entry.role, entry.quiz ? '' : entry.text || entry.content, entry.quote || '');
      if (entry.quiz) renderQuiz(node, entry.quiz, entry);
      else if (entry.role === 'assistant') renderReply(node, entry.content, true);
    }
    $('[data-chat-action="simpler"]').hidden = !conversation.some(entry => entry.role === 'assistant');
  }
  function resetChat() {
    aiController?.abort(); contextVersion++; aiBusy = false; pendingAction = null; conversation = []; lastContext = null; clearContext(); persistChat(); restoredOwner = null;
    if (!assistant) return;
    $('.chat-messages').replaceChildren(); $('.chat-empty').hidden = false; $('#assistant-question').value = ''; status('.assistant-status','');
    $('[data-chat-action="simpler"]').hidden = true; updateGate();
  }
  // Empty state: three article-specific questions built from this page's own vocabulary,
  // each one sends through the normal compose path.
  function buildSuggestions() {
    const host = $('.chat-suggestions'); if (!host || !article) return;
    const scope = context?.selection ? 'quote' : 'article';
    if (host.dataset.scope === scope) return;
    const seen = new Set(), words = [];
    $$('.article-content .vocab').forEach(button => {
      const term = button.dataset.term?.trim();
      if (term && !seen.has(term.toLowerCase())) { seen.add(term.toLowerCase()); words.push(term); }
    });
    if (words.length < 4) return;
    // Compare only related terms actually present in this article.
    const pairs = [
      ['articulate', 'communicate'], ['forecast', 'projection'], ['aggregate', 'collate'],
      ['arterial road', 'collector road'], ['forward slash', 'backslash'],
      ['transit', 'commute'], ['assess', 'inspect'], ['vague', 'confusing'],
      ['renovate', 'fitout']
    ];
    const pair = pairs.find(terms => terms.every(term => seen.has(term)));
    const remaining = words.filter(term => pair ? !pair.includes(term.toLowerCase()) : term !== words[1]);
    const [example, meaning] = remaining.slice(-2);
    const questions = scope === 'quote' ? [
      '这段话在文中是什么意思？',
      '用更简单的英语改写这段话',
      '讲讲这里的用词和搭配'
    ] : [
      pair ? `${pair[0]} 和 ${pair[1]} 有什么区别？` : `把含有 ${words[1]} 的原句改写得更简单`,
      `用 ${example} 造个句`,
      `这一幕里 ${meaning} 是什么意思？`
    ];
    host.dataset.scope = scope;
    host.replaceChildren(...questions.map(question => {
      const card = document.createElement('button');
      card.type = 'button'; card.className = 'chat-suggestion';
      const label = document.createElement('span'); label.textContent = question;
      card.append(label);
      card.addEventListener('click', () => sendMessage({ question }));
      return card;
    }));
  }
  buildSuggestions();
  function addMessage(role,text,quote='') {    $('.chat-empty').hidden = true;
    const node = document.createElement('div'); node.className = `chat-message ${role}`;
    if (quote) { const block = document.createElement('blockquote'); block.textContent = quote; node.append(block); }
    if (text) { const p = document.createElement('p'); p.textContent = text; node.append(p); }
    $('.chat-messages').append(node); scrollChat(); return node;
  }
  function scrollChat(anchor) {
    requestAnimationFrame(() => {
      const el = $('.chat-scroll');
      if (!el) return;
      if (!anchor?.isConnected) { el.scrollTop = el.scrollHeight; return; }
      const target = innerWidth < 1024 && anchor.offsetHeight > el.clientHeight * .4
        ? anchor.nextElementSibling || anchor : anchor;
      el.scrollTop += target.getBoundingClientRect().top - el.getBoundingClientRect().top - 18;
    });
  }
  function recentHistory() {
    const output = []; let bytes=0;
    for (const entry of conversation.slice(-8).reverse()) {
      const content = entry.content.slice(0,3000), length = new TextEncoder().encode(content).length;
      if (bytes+length>4000) break;
      output.unshift({role:entry.role,content}); bytes+=length;
    }
    return output;
  }
  function renderReply(node, text, copyable = false) {
    node.replaceChildren();
    for (const paragraph of text.split(/\n\s*\n/)) { const p=document.createElement('p'); p.textContent=paragraph; node.append(p); }
    if (copyable) addCopy(node,text);
  }
  function addCopy(node,text) {
    if (!navigator.clipboard?.writeText) return;
    const copy = document.createElement('button');
    copy.type = 'button';
    copy.className = 'chat-copy';
    copy.setAttribute('aria-label', '复制回答');
    copy.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="8" y="3" width="12" height="15" rx="2"/><path d="M4 7v12a2 2 0 0 0 2 2h10"/></svg><span role="status"></span>';
    let timer;
    copy.onclick = async () => {
      const feedback = copy.lastElementChild;
      try { await navigator.clipboard.writeText(text); feedback.textContent = '已复制'; }
      catch { feedback.textContent = '请长按文字复制'; }
      clearTimeout(timer);
      timer = setTimeout(() => { feedback.textContent = ''; }, 1800);
    };
    node.append(copy);
  }
  function renderQuiz(node,questions,entry) {
    node.replaceChildren(); const intro=document.createElement('p'); intro.textContent='选一个答案，看看你有没有读懂。'; node.append(intro);
    questions.forEach((q,index) => {
      const section=document.createElement('section'); section.className='chat-quiz';
      const title=document.createElement('h3'); title.textContent=`${index+1}. ${q.question}`;
      const choices=document.createElement('div'); choices.className='quiz-choices'; choices.setAttribute('role','group'); choices.setAttribute('aria-label',`第 ${index+1} 题答案`);
      const prefix=/^\s*(?:\(([A-D])\)|（([A-D])）|([A-D])[.、:：)）．]|([A-D])\s+(?=\S))\s*/;
      const labels=q.options.map(option=>option.match(prefix)?.slice(1).find(Boolean));
      const optionPrefix=labels.every(Boolean)&&new Set(labels).size===4?prefix:/^\s*(?:\([A-D]\)|（[A-D]）|[A-D][.、:：)）．])\s*/;
      q.options.forEach((option,i) => {
        const button=document.createElement('button'); button.type='button'; button.className='quiz-choice'; button.setAttribute('aria-pressed','false');
        const letter=document.createElement('span'); letter.textContent=String.fromCharCode(65+i); const text=document.createElement('span'); text.textContent=option.replace(optionPrefix,'').trim(); button.append(letter,text);
        const choose = (replaying = false) => {
          [...choices.children].forEach((el,j)=>{ el.disabled=true; el.setAttribute('aria-pressed',String(j===i)); if(j===q.answer) el.classList.add('is-correct'); });
          const feedback=document.createElement('p'); feedback.className='quiz-feedback'; feedback.setAttribute('role','status'); feedback.textContent=`${i===q.answer?'答对了。':`正确答案是 ${String.fromCharCode(65+q.answer)}。`} ${q.explanation}`; section.append(feedback);
          if (!replaying) { if(entry) { entry.answers ||= {}; entry.answers[index]=i; } conversation.push({role:'user',content:`第 ${index+1} 题我选 ${String.fromCharCode(65+i)}。`,inline:true},{role:'assistant',content:feedback.textContent,inline:true}); persistChat(); }
        };
        button.addEventListener('click',()=>choose()); choices.append(button);
        if (entry?.answers?.[index] === i) queueMicrotask(()=>choose(true));
      }); section.append(title,choices); node.append(section);
    });
  }
  // Measure the browser's actual wrap point, including mixed English/Chinese.
  function appendLine(paragraph, text) {
    const span=document.createElement('span');
    span.className='chat-line';
    span.textContent=text;
    paragraph.append(span);
    const range=new Range();
    range.setStart(span.firstChild,0);
    let low=1, high=text.length;
    while(low<high) {
      const mid=Math.ceil((low+high)/2);
      range.setEnd(span.firstChild,mid);
      const rects=range.getClientRects();
      if(rects.length && rects[rects.length-1].top>rects[0].top+5) high=mid-1;
      else low=mid;
    }
    if(/[\uD800-\uDBFF]/.test(text[low-1]))low++;
    span.textContent=text.slice(0,low);
    return low;
  }

  async function streamReply(node,input,signal) {
    const scroller=$('.chat-scroll');
    const progress=new AbortController();
    const stop=()=>progress.abort();
    signal.addEventListener('abort',stop,{once:true});
    const streamId=crypto.randomUUID?.();
    let shown='', target='', paragraph, timer, pollTimer, finish;
    const reduced=matchMedia('(prefers-reduced-motion:reduce)');
    function paint() {
      timer=null;
      if(signal.aborted || !node.isConnected) { finish?.(); return; }
      const follow=scroller.scrollHeight-scroller.clientHeight-scroller.scrollTop<48;
      if(!shown) {
        node.replaceChildren();
        node.removeAttribute('aria-label');
        node.setAttribute('aria-busy','true');
      }
      const rest=target.slice(shown.length);
      const gap=rest.match(/^\n\s*\n/)?.[0]||'';
      if(!paragraph || gap) {
        paragraph=document.createElement('p');
        node.append(paragraph);
      }
      const part=rest.slice(gap.length).split(/\n\s*\n/,1)[0];
      if(reduced.matches || document.hidden || !node.offsetWidth) {
        renderReply(node,target);
        paragraph=node.lastElementChild;
        shown=target;
      } else {
        shown+=gap+part.slice(0,appendLine(paragraph,part));
      }
      if(follow)scroller.scrollTop=scroller.scrollHeight;
      if(shown.length<target.length)timer=setTimeout(paint, Math.max(40,130-(target.length-shown.length)/5));
      else finish?.();
    }
    async function poll() {
      if(progress.signal.aborted)return;
      try {
        const {reply}=await api('ai-progress',{streamId},{signal:progress.signal});
        if(!progress.signal.aborted && reply && reply.length>target.length && reply.startsWith(target)) {
          target=reply;
          if(!timer)paint();
        }
      } catch { /* The main request remains authoritative. */ }
      if(!progress.signal.aborted)pollTimer=setTimeout(poll,target?350:650);
    }
    try {
      if(streamId)pollTimer=setTimeout(poll,650);
      const response=await api('ai',{...input,streamId},{signal});
      stop();
      signal.throwIfAborted();
      target=response.result.reply;
      if(!target.startsWith(shown)) { shown=''; paragraph=null; }
      if(shown!==target)await new Promise(resolve=>{
        finish=resolve;
        if(!timer)paint();
      });
      signal.throwIfAborted();
      const follow=scroller.scrollHeight-scroller.clientHeight-scroller.scrollTop<48;
      addCopy(node,target);
      if(follow)scroller.scrollTop=scroller.scrollHeight;
      return response;
    } finally {
      stop();
      clearTimeout(timer);
      clearTimeout(pollTimer);
      signal.removeEventListener('abort',stop);
      node.removeAttribute('aria-busy');
    }
  }
  async function sendMessage(action) {
    if (!assistant || aiBusy) return;
    if (!action.wholeArticle && !action.scope && context) action={...action,scope:{...context},quote:action.quiz?'':context.selection};
    if (action.quiz && action.scope?.reference?.mode === 'study') action = {...action, scope:{part:action.scope.part, paragraph:0}, quote:''};
    if (restoringSession) { pendingAction = action; return; }
    if (sessionUnavailable) { pendingAction = action; restoreSession(); return; }
    if (!user) { pendingAction=action; status('.assistant-status','请先登录，再发送问题。'); showDialog(account,$('.assistant-login')); return; }
    const question=action.question.trim(); if(!question) return;
    const scope=action.wholeArticle?null:action.scope || (context ? {...context} : action.quiz?null:lastContext), history=recentHistory();
    const input={action:action.quiz?'quiz':'chat',article:article.dataset.article,...(scope ? {part:scope.part,paragraph:scope.paragraph,selection:scope.sourceSelection || scope.selection,...(scope.reference?{reference:scope.reference}:{})} : {}),question,...(!action.quiz?{history}: {})};
    if(action.quiz&&!scope) { const paragraph=currentParagraph(); input.part=paragraph.closest('.part-section').id; input.paragraph=Number(paragraph.dataset.paragraph); }
    const label=action.quiz?`给第 ${input.part.replace('part-','')} 节出 3 道自测题。`:question;
    const quote=action.quiz?'':action.quote || '';
    const userNode=addMessage('user',label,quote);
    userNode.classList.add('is-arriving');
    if(action.wholeArticle||action.quiz)lastContext=null;
    else if(scope)lastContext={part:scope.part,paragraph:scope.paragraph,selection:scope.sourceSelection||scope.selection,reference:scope.reference};
    // Keep the scope chip visible through this answer and subsequent questions.
    const pending=addMessage('assistant',''); pending.setAttribute('aria-label','正在回答'); const dots=document.createElement('span'); dots.className='chat-pending'; dots.innerHTML='<i></i><i></i><i></i>'; pending.append(dots);
    if (action.composed) $('#assistant-question').value='';
    aiBusy=true; updateGate(); status('.assistant-status',''); aiController=new AbortController(); const version=contextVersion;
    try {
      const {signal}=aiController;
      const response=action.quiz ? await api('ai',input,{signal}) : await streamReply(pending,input,signal);
      if(version!==contextVersion) return;
      pending.removeAttribute('aria-label');
      conversation.push({role:'user',content:`${label}${quote?'\n引用：'+quote:''}`,text:label,quote});
      if(action.quiz) { const entry={role:'assistant',content:JSON.stringify(response.result.questions),quiz:response.result.questions}; conversation.push(entry); renderQuiz(pending,response.result.questions,entry); }
      else conversation.push({role:'assistant',content:response.result.reply});
      conversation = conversation.slice(-30); persistChat();
      $('[data-chat-action="simpler"]').hidden=false;
    } catch(error) {
      if(version!==contextVersion) return;
      if(error.name==='AbortError'){
        pending.removeAttribute('aria-label');
        if(pending.querySelector('p')) {
          const stopped=document.createElement('p'); stopped.textContent='已停止回答。'; pending.append(stopped);
        } else renderReply(pending,'已停止回答。');
        return;
      }
      pending.removeAttribute('aria-label'); pending.classList.add('is-error'); renderReply(pending,error.message);
      const retry=document.createElement('button'); retry.type='button'; retry.className='chat-retry'; retry.textContent='重试'; retry.onclick=()=>{ userNode.remove(); pending.remove(); sendMessage({...action,scope,composed:false}); }; pending.append(retry);
    } finally { if(version===contextVersion) { aiBusy=false; updateGate(); if(action.quiz)scrollChat(userNode); } }
  }
  if(assistant) {
    window.bindDrawerSwipe?.(assistant, "down", closeChat, () => innerWidth < 1024 && !assistant.hidden);
    const subtitle = document.createElement('span');
    subtitle.className = 'chat-article';
    subtitle.textContent = `第${article.dataset.article.padStart(2,'0')}幕 · ${article.querySelector('h1').getAttribute('aria-label') || article.querySelector('h1').textContent}`;
    $('#assistant-title').after(subtitle);
    const more = document.createElement('button');
    more.type = 'button';
    more.className = 'chat-more';
    more.setAttribute('aria-label','快捷提问');
    more.setAttribute('aria-expanded','false');
    $('.chat-actions').id = 'chat-shortcuts';
    more.setAttribute('aria-controls','chat-shortcuts');
    more.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v16M4 12h16"/></svg>';
    $('.chat-form').prepend(more);
    const hideActions = () => more.setAttribute('aria-expanded','false');
    more.onclick = event => {
      const opening = more.getAttribute('aria-expanded') !== 'true';
      more.setAttribute('aria-expanded',String(opening));
      if (opening && !event.detail) $('.chat-actions button:not(:disabled)')?.focus();
    };
    document.addEventListener('click', event => {
      if (more.getAttribute('aria-expanded') === 'true' && !more.contains(event.target)) hideActions();
    },true);
    assistant.addEventListener('focusin', event => { if (!event.target.closest('.chat-more,.chat-actions')) hideActions(); });
    assistant.addEventListener('close',hideActions);
    assistant.addEventListener('keydown', event => {
      if (event.key !== 'Escape' || more.getAttribute('aria-expanded') !== 'true') return;
      event.preventDefault(); event.stopPropagation(); hideActions(); more.focus();
    });
    $$('.assistant-open').forEach(button => button.addEventListener('click',event=>assistant.open ? closeChat() : openChat(event.currentTarget)));
    $('.chat-close').addEventListener('click',closeChat);
    $('.chat-send').addEventListener('click',event=>{if(aiBusy){event.preventDefault();aiController?.abort();}});
    $('.chat-new').addEventListener('click',()=>{resetChat();$(innerWidth<1024?'#assistant-title':'#assistant-question').focus({preventScroll:true});});
    $('.context-clear').addEventListener('click',()=>{clearContext();persistChat();});
    $('.context-return').addEventListener('click',()=>{ const target=context?.element; const jump=()=>target?.scrollIntoView({block:'center',behavior:'instant'}); if(innerWidth<1024) closeChat(jump); else jump(); });
    $('.assistant-login').addEventListener('click',()=>{ if (sessionUnavailable) restoreSession(); else showDialog(account,$('.assistant-login')); });
    // Keep the article selectable while the desktop panel is open.
    document.addEventListener('focusin', event => {
      if (chatLockY === null || assistant.hidden || account.open || assistant.contains(event.target)) return;
      $('#assistant-title').focus({preventScroll:true});
    });
    document.addEventListener('keydown', event => {
      if (event.key !== 'Tab' || chatLockY === null) return;
      const panel = account.open ? account : assistant;
      const controls = [...panel.querySelectorAll('button, input, textarea, a[href], [tabindex]')]
        .filter(el => el.tabIndex >= 0 && !el.disabled && el.getClientRects().length && !el.closest('[inert]'));
      const first = controls[0], last = controls.at(-1);
      if (!first) return;
      if (event.shiftKey ? document.activeElement === first || !controls.includes(document.activeElement)
                         : document.activeElement === last || !panel.contains(document.activeElement)) {
        event.preventDefault();
        (event.shiftKey ? last : first).focus();
      }
    });
    $('#assistant-question').addEventListener('input',updateGate);
    $('.chat-form').addEventListener('submit',event=>{event.preventDefault();sendMessage({question:$('#assistant-question').value,composed:true});});
    $('#assistant-question').addEventListener('keydown',event=>{if(innerWidth>=1024&&event.key==='Enter'&&!event.shiftKey&&!event.isComposing){event.preventDefault();$('.chat-form').requestSubmit();}});
    $$('[data-chat-action]').forEach(button=>button.addEventListener('click',()=>{if(button.dataset.chatAction==='summary'){clearContext();lastContext=null;}sendMessage({question:button.dataset.chatAction==='summary'?'请简要概括这篇文章。':button.dataset.chatAction==='simpler'?'请把你刚才的回答讲得简单些。':'给这一节出 3 道自测题。',quiz:button.dataset.chatAction==='quiz',wholeArticle:button.dataset.chatAction==='summary'});}));
    assistant.addEventListener('cancel',event=>{event.preventDefault();closeChat();});
    assistant.addEventListener('click',event=>{if(event.target!==assistant)return;const r=assistant.getBoundingClientRect();if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)closeChat();});
    document.addEventListener('keydown',event=>{if(event.key==='Escape'&&!assistant.hidden&&!$('dialog[open]:modal')) closeChat();});
    assistant.addEventListener('focusin',sizeChatViewport);
    assistant.addEventListener('focusout',()=>requestAnimationFrame(sizeChatViewport));
    window.addEventListener('resize',sizeChatViewport);
    window.visualViewport?.addEventListener('resize',sizeChatViewport);
    window.visualViewport?.addEventListener('scroll',sizeChatViewport);
    matchMedia('(min-width: 1024px)').addEventListener('change',()=>{if(!assistant.hidden)sizeChatViewport();});
    // Non-modal: desktop keeps the panel while the page is used; on phones a click outside the sheet drops it.
    // QA-07: while the login (or any modal) is over the AI panel, a click only belongs to that top layer.
    document.addEventListener('click',event=>{if(innerWidth>=1024||assistant.hidden||!assistant.open||account?.open||$('dialog[open]:modal')||event.target.closest('.account-dialog, .assistant-panel, .assistant-open, .library-dialog, .settings-dialog, .settings-open, #word-popover'))return;closeChat();},true);
  }
  const selectionButton = $('.selection-explain'); let selectionContext = null;
  document.addEventListener('click', event => { if (event.detail > 0 && event.target.closest('.vocab') && window.getSelection()?.toString().trim()) event.stopImmediatePropagation(); }, true);
  // Vocab terms are inline spans now; this still keeps a drag that starts on a word as text selection
  // (across words and paragraphs) while plain clicks still open the word card.
  let wordDrag = null;
  const caretAt = (x,y) => {
    if (document.caretPositionFromPoint) { const point = document.caretPositionFromPoint(x,y); return point && { node: point.offsetNode, offset: point.offset }; }
    const range = document.caretRangeFromPoint?.(x,y); return range && { node: range.startContainer, offset: range.startOffset };
  };
  document.addEventListener('pointerdown', event => {
    if (event.pointerType !== 'mouse' || event.button !== 0 || !event.target.closest('.article-content .vocab')) return;
    const anchor = caretAt(event.clientX,event.clientY);
    if (anchor) wordDrag = { anchor, x:event.clientX, y:event.clientY, paragraph:event.target.closest('p[data-paragraph], [data-study-block]') };
  });
  document.addEventListener('pointermove', event => {
    if (!wordDrag || !event.buttons || Math.hypot(event.clientX-wordDrag.x,event.clientY-wordDrag.y)<6) return;
    const focus = caretAt(event.clientX,event.clientY);
    if (!focus || !(articleBody || wordDrag.paragraph)?.contains(focus.node)) return;
    window.closeWordPopover?.(false, true);
    event.preventDefault(); window.getSelection()?.setBaseAndExtent(wordDrag.anchor.node,wordDrag.anchor.offset,focus.node,focus.offset);
  });
  document.addEventListener('pointerup', () => wordDrag = null);
  document.addEventListener('pointercancel', () => wordDrag = null);
  // CE-22: any selection inside the article body (one line, several lines, across vocab words or
  // paragraphs) gets the 问 AI button. Parts outside the body are trimmed off; the AI gets the full text.
  const articleBody = article?.querySelector('.article-content');
  const readable = '.mode-panel:not([hidden]) p[data-paragraph], [data-study-block]';
  const shown = node => node.getClientRects().length > 0;
  document.addEventListener('selectionchange', () => {
    const selection = window.getSelection();
    if (!article || !articleBody || !selection?.rangeCount || selection.isCollapsed || account.open) { selectionButton.hidden = true; return; }
    const range = selection.getRangeAt(0);
    const startIn = articleBody.contains(range.startContainer), endIn = articleBody.contains(range.endContainer);
    if (!startIn && !endIn && !range.intersectsNode(articleBody)) { selectionButton.hidden = true; return; }
    if (!startIn || !endIn) {
      // Trim to the body; the trimmed selection fires selectionchange again and is handled below.
      const trimmed = range.cloneRange();
      if (!startIn) trimmed.setStart(articleBody, 0);
      if (!endIn) trimmed.setEnd(articleBody, articleBody.childNodes.length);
      if (trimmed.collapsed) { selectionButton.hidden = true; return; }
      selection.removeAllRanges(); selection.addRange(trimmed); return;
    }
    const text = selection.toString();
    const paragraphs = [...articleBody.querySelectorAll(readable)].filter(node => shown(node) && range.intersectsNode(node) && node.textContent.trim());
    if (!paragraphs.length || !text.trim() || text.length > 1500) { selectionButton.hidden = true; return; }
    const paragraph = paragraphs[0];
    let single = null;
    if (paragraphs.length === 1) {
      // Same paragraph: keep the exact-position reference, clamped to that paragraph.
      single = range.cloneRange();
      if (!paragraph.contains(single.startContainer)) single.setStart(paragraph, 0);
      if (!paragraph.contains(single.endContainer)) single.setEnd(paragraph, paragraph.childNodes.length);
    }
    selectionContext = { paragraph, text, range: single, fullRange: range.cloneRange(), multi: paragraphs.length > 1 };
    if (assistant && !assistant.hidden) { applySelectionContext(selectionContext); selectionButton.hidden = true; return; }
    // Placement (Lyra Q8): 8px under the last line; if no room, 8px above the first line; only if neither
    // fits, just above the dock / viewport bottom — and never on top of the selection's last line.
    const rects = [...range.getClientRects()].filter(rect => rect.width > 0 && rect.height > 0);
    const last = rects[rects.length - 1] || range.getBoundingClientRect(), first = rects[0] || last;
    selectionButton.hidden = false;
    const width = selectionButton.offsetWidth, height = selectionButton.offsetHeight || 36;
    const gap = matchMedia('(pointer: coarse)').matches ? 16 : 8; // phones: clear the system copy menu
    const dock = document.querySelector('.reader-tools'); const dockTop = dock && dock.getClientRects().length ? dock.getBoundingClientRect().top : innerHeight;
    const header = document.querySelector('.site-header'); const headerBottom = header ? Math.max(0, header.getBoundingClientRect().bottom) : 0;
    const minTop = Math.max(8, headerBottom + 8), maxTop = Math.min(innerHeight, dockTop) - height - 8;
    const clampX = x => Math.max(8, Math.min(innerWidth - width - 8, x));
    let top = last.bottom + gap, left = clampX(last.right - width);
    if (top > maxTop) {
      top = first.top - 8 - height; left = clampX(first.left);
      if (top < minTop) {
        top = maxTop; left = clampX(last.right - width);
        if (last.bottom > 0 && last.top < innerHeight && last.top < top + height && last.bottom > top) top = Math.max(minTop, last.top - 8 - height);
      }
    }
    selectionButton.style.left = `${left}px`;
    selectionButton.style.top = `${top}px`;
  });
  function applySelectionContext(sel) {
    if (!sel.multi) { setContext(sel.paragraph, sel.text, sel.range); return; }
    // Across paragraphs: the server's exact-position reference is single-paragraph only, so send the full
    // selected text without a reference; the start paragraph supplies the part/paragraph position.
    setContext(sel.paragraph, sel.text, null, sel.fullRange);
  }
  selectionButton.addEventListener('pointerdown', event => event.preventDefault());
  selectionButton.addEventListener('click', () => { if (!selectionContext) return; applySelectionContext(selectionContext); selectionButton.hidden = true; openChat(); });
  window.addEventListener('scroll', () => selectionButton.hidden = true, { passive: true });
  async function restoreSession() {
    const initialToken = token;
    if (!initialToken) {
      restoringSession = false;
      sessionUnavailable = false;
      updateAccount();
      await Promise.race([document.fonts.ready, new Promise(r => setTimeout(r, 1500))]);
      if (!token) offerResume();
      return;
    }
    restoringSession = true; sessionUnavailable = false; updateAccount();
    try {
      const result = await api('session');
      if (token !== initialToken) return;
      if (result.user) {
        setSession(token, result.user);
        favorites = read(favoritesKey(), {});
        pendingFavorites = read(pendingFavKey(), {});
        restoreChat();
        notifyFavorites();
        await acceptCloudState(result.state);
        if (result.favorites) acceptCloudFavorites(result.favorites);
        mergeGuestFavoritesOnLogin();
      }
      else { setSession('', null); await Promise.race([document.fonts.ready, new Promise(r => setTimeout(r, 1500))]); offerResume(); }
    } catch { if (token === initialToken) sessionUnavailable = !!token; }
    finally {
      if (token === initialToken || !token) {
        restoringSession = false; updateAccount();
        if (user && pendingAction) { const action = pendingAction; pendingAction = null; sendMessage(action); }
      }
    }
  }
  window.addEventListener('pageshow', () => { if (user && assistant) { restoredOwner = null; restoreChat(); } });
  document.addEventListener('visibilitychange', () => { if (!document.hidden && user && assistant && !aiBusy) { restoredOwner = null; restoreChat(); } });
  if (unifiedAuth) {
    const controls = document.createElement('div');
    controls.className = 'zyulux-login';
    controls.innerHTML = '<p class="zyulux-login-brand"><strong>zyulux.com</strong><span>统一登录</span></p>' +
      '<button type="button" class="service-primary auth-submit" data-zyulux-login>继续登录</button>' +
      '<button type="button" class="service-text" data-zyulux-signup>创建账号</button><p class="auth-status" role="status"></p>';
    controls.firstElementChild.after($('.auth-remember'));
    $('#auth-form').hidden = true;
    $('.account-switch').hidden = true;
    $('.auth-view').append(controls);
    const message = controls.querySelector('.auth-status');
    const resetLogin = () => {
      controls.querySelectorAll('button').forEach(action => action.disabled = false);
      message.textContent = '';
      message.classList.remove('is-error');
    };
    window.addEventListener('pageshow', event => { if (event.persisted) resetLogin(); });
    for (const button of controls.querySelectorAll('button')) {
      button.addEventListener('click', async () => {
        controls.querySelectorAll('button').forEach(action => action.disabled = true);
        message.classList.remove('is-error');
        message.textContent = '正在打开统一登录…';
        try { await unifiedAuth.start(button.hasAttribute('data-zyulux-signup'), $('#auth-remember').checked); }
        catch {
          resetLogin();
          message.classList.add('is-error');
          message.textContent = '暂时无法打开统一登录，请重试。';
        }
      });
    }
  }
  const authNav = $('.auth-view .account-nav');
  if (authNav) $('.auth-view').append(authNav);
  async function finishLogin() {
    try {
      const credentials = await callback.finish();
      const result = await api('zyulux-session', {idToken:credentials.id_token, remember:callback.remember}, {authToken:''});
      setSession(result.token, result.user, callback.remember, result.expiresAt);
      location.replace(callback.returnTo.href);
    } catch {
      await restoreSession();
      showDialog(account, $('.account-open'));
      $('.zyulux-login .auth-status').classList.add('is-error');
      $('.zyulux-login .auth-status').textContent = '登录未完成，请再试一次。';
    }
  }
  window.askAssistantAboutWord = (wordEl) => {
    if (!wordEl || !assistant) return;
    window.closeWordPopover?.(false, true);
    const term = (wordEl.dataset.term || wordEl.textContent || '').trim();
    const paragraph = wordEl.closest('p[data-paragraph], [data-study-block]');
    if (paragraph && article?.contains(paragraph)) {
      const fullText = paragraph.textContent || '';
      const sent = extractSentence(paragraph, wordEl, term);
      const start = fullText.indexOf(sent);
      if (sent && start >= 0 && fullText.indexOf(sent, start + 1) < 0) {
        setContext(paragraph, sent, null, null);
        const mode = paragraph.hasAttribute('data-study-block') ? 'study' : (paragraph.closest('.mode-panel')?.dataset.panel === 'english' ? 'english' : 'weave');
        context.reference = { mode, start, end: start + sent.length };
        context.sourceSelection = sent;
      } else {
        setContext(paragraph, term, null, null);
      }
    } else {
      clearContext();
    }
    openChat(wordEl);
    const input = $('#assistant-question');
    if (input && term) {
      input.value = `请详细解释 “${term}” 在这里的用法，以及它在现代英语和口语中的其他常见意思与搭配。`;
      input.dispatchEvent(new Event('input', { bubbles: true }));
    }
  };
  if (callback) finishLogin();
  else {
    restoreSession();
    if (legacyInvite) showDialog(account, $('.account-open'));
  }
})();


