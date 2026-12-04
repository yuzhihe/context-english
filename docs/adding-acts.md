# Adding New Acts (`articles/NN/`)

When adding new articles (`NN`), update all of the following in the same change so navigation, pronunciation, AI Assistant, and counts stay in sync:

1. **`articles/NN/index.html`**: Follow the article shell (`<span class="vocab" role="button" tabindex="0">`, `usage-band`, `article-outline`, `desktop-toc`, `mobile-toc-list`, `next-scene`). The weave and English panels must have identical vocab terms and counts per Part, and every vocab span must include both IPA (`data-pronunciation`, `data-pronunciation-label`, `data-tooltip`, `aria-label`) and `data-audio` MP3 by default.
2. **Previous latest article (`articles/(NN-1)/index.html`)**: Update its `next-scene` band from `"已经读到最新一幕"` to link to `../NN/index.html`.
3. **Library drawer**: Keep the library catalog in sync (`LIBRARY_CATALOG` in `app.js`, or any static `<dialog class="library-dialog">` lists across pages; mark `is-current` only on the active page).
4. **Homepage (`index.html`)**: Add the new act(s) to the article index, move the latest marker to the newest act, update the featured act showcase and total act count, and update the sentence count if new sentences were added.
5. **Sentence Collection (`sentences/index.html`)**: Append new native examples with sequential `sentence-N` IDs and `data-act="NN"`, and update `#sentence-count`.
6. **Title maps (`app.js` & `services.js`)**: Add the new act number(s) to `ARTICLE_TITLES` (used by favorites and continue-reading).
7. **Backend (`backend/content.json`)**: Add the new act entries (2-space indented, matching `paragraphs`, `weaveParagraphs`, `studyBlocks`, and `terms`) so AI Assistant quoting and 3-question quizzes work; merging to `master` auto-deploys Lambda.
8. **Audio & IPA (`audio/` & `data/phonetics.json`)**: Run `node scripts/sync-pronunciation.mjs --articles NN` to synthesize missing Piper `en_US-ljspeech-medium` MP3s (`sha256(term.trim().toLowerCase()).slice(0, 16).mp3`) and populate AmE IPA (`data/phonetics.json` + `cmudict.dict`) plus `data-pronunciation` / `data-audio` attributes, then verify 100% coverage with `node scripts/sync-pronunciation.mjs --articles NN --check`. (`scripts/` and `data/` are excluded from `amplify.yml` and are never published.)
9. **Dedup history (`data/used-vocab-index.jsonl`)**: Append delivered targets (`article_used`) and verified body-text duplicates (`body_present`) after QA.
10. **Act count**: Update the act count (`xNN`) at the top of `AGENTS.md`.
