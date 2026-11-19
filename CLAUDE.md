# Context English (ce) — standing rules for coding agents (read every run)
Static site: index.html, sentences/index.html, articles/NN/index.html (x25), app.js, services.js, reading-modes.js, styles.css, services.css. Backend: Lambda behind window.CONTEXT_CONFIG.apiBase (runtime-config.js).
Production: anything merged to `master` auto-deploys to https://ce.zyulux.com (AWS Amplify). The owner (懂事长) is currently the only user and checks production himself.
Publishing: amplify.yml copies an explicit list of files/folders into the site — add any new top-level page folder there or it won't ship.

## How to work
- Do the task you are given; don't re-audit the whole project. Use your own judgement on how to build and how to verify it.
- Testing: check what you changed in proportion to the change, in whatever way you judge best (local server, Playwright, screenshots, reading code). No fixed test suite is required. tests-dev/qa.js and tests-dev/static-check.js are old, partly outdated helpers — optional; ignore their pre-existing failures.
- You may look at screenshots/images to check visuals.
- You may look things up on the web (docs etc.).
- Git: work on the branch you're given; local commits are fine. Do not push, merge to master, or deploy — Orion does that. No AWS changes.
- Backend/API, runtime-config.js and backend URLs: only change if the task covers it; keep ids/JS hooks other code depends on (adding classes is fine).
- Don't run commands that wait for keyboard input (interactive prompts, pagers; use `git --no-pager`). Long-running servers go in the background.
- Tip: the same markup edit across all 25 article pages is easiest with a small script; check every file changed.
- End with a short report: what changed (files), how you verified it, anything you were unsure about or deviated from.

## Design rules (owner's, non-negotiable)
- Design is the product's differentiator: deliberate typography, layout, colour and spacing; nothing crude, half-templated or "AI-flavoured". Base components on mature design sources (shadcn/ui, Radix, Apple HIG…) and the site's existing tokens/components rather than inventing new styles.
- Serif (Newsreader / Noto Serif SC) only for article body text and article/content titles. Never on buttons, labels, nav, dialogs, forms or other UI. UI font: var(--font-ui). Exception: the brand wordmark (.site-name, .footer-wordmark) keeps its current look.
- No UI subtext (small grey explanatory lines under buttons/titles). Clickable things must look clickable (rounded, icon + label).
- No icons inside tinted squares/circles. No light-fill + outline buttons; no bordered buttons.
- All controls rounded, never square — use the existing radius tokens.
- No 1px hairline dividers or border separators; use whitespace or soft bands/waves.
- No scroll hints. No ↗ arrows. Low-saturation token colours only.
- No horizontal overflow at phone (360/390) or desktop (1440) widths. Light and dark themes both correct.
- Closing an overlay plays its opening animation in reverse.

## Behaviour that must not regress
- Word popover: while a card is open, any tap outside it (another vocab word included) only closes it; the next tap opens the other word. Tapping 发音/收藏 inside the card doesn't close it.
- Long vocab phrases wrap inline like body text.
- Keep existing features working: theme toggle, drawers/sheets (swipe to close), settings (incl. 自动发音), login/account, AI panel, reading modes, table of contents, sentences search, progress, font size.
- Act numbers are Chinese numerals (「第五幕」); two-digit "01" only for Part numbers and the dock counter. Breakpoint: desktop ≥1024px, mobile ≤1023px. On mobile the theme toggle lives only in the settings popover.

## Backend
- The backend (Lambda `context-english-api`) lives in `backend/`; merging to master deploys (via `.github/workflows/deploy-backend.yml`) it automatically (see `backend/README.md`). Agents may edit it when a task needs; env vars/secrets are never in git.

## Adding new acts (content updates)
When adding new articles (`NN`), update all of the following in the same PR so navigation, AI Assistant, and counts stay in sync:
- `articles/NN/index.html`: follow the latest article shell (`<span class="vocab" role="button" tabindex="0">`, `usage-band` waves, `article-outline`, `desktop-toc`, `mobile-toc-list`, `next-scene`); weave and English panels must have identical vocab terms and counts per Part, and every vocab span must include both IPA (`data-pronunciation`, `data-pronunciation-label`, `data-tooltip`, `aria-label`) and `data-audio` MP3 by default.
- Previous latest article (`articles/(NN-1)/index.html`): change its `next-scene` band from "已经读到最新一幕" to link to `../NN/index.html`.
- Library drawer (`<dialog class="library-dialog">`): append the new act(s) across `index.html`, all `articles/*/index.html`, `sentences/index.html`, and `favorites/index.html` (mark `is-current` only on the active page).
- `index.html`: update the hero to the newest act (eyebrow, title, Chinese title, CTA, editorial SVG), update `archive-heading` count (`NN 篇 · 按幕排列`), move `<span class="article-new"> · 最新</span>` to the newest row, and update the endzone sentence count if new sentences were added.
- `sentences/index.html`: append new native examples with sequential `sentence-N` IDs and `data-act="NN"`, and update `#sentence-count`.
- `app.js` & `services.js`: add the new act number(s) to `ARTICLE_TITLES` (used by favorites / continue-reading).
- `backend/content.json`: add the new act entries (2-space indented, matching `paragraphs`, `weaveParagraphs`, `studyBlocks`, and `terms`) so AI Assistant quoting and 3-question quizzes work; merging to `master` auto-deploys Lambda.
- `audio/` & `data/phonetics.json` (required by default for every new act): run `node scripts/sync-pronunciation.mjs --articles NN` to synthesize missing Piper `en_US-ljspeech-medium` MP3s (`sha256(term.trim().toLowerCase()).slice(0, 16).mp3`) and populate AmE IPA (`data/phonetics.json` + `cmudict.dict`) plus `data-pronunciation`/`data-audio` attributes, then verify 100% coverage with `node scripts/sync-pronunciation.mjs --articles NN --check` before opening a PR. (`scripts/` and `data/` are excluded from `amplify.yml` and are never published to the site.)
- `data/used-vocab-index.jsonl`: append delivered targets (`article_used`) and verified body-text duplicates (`body_present`) after QA so dedup history lives in git (`data/` is not in `amplify.yml` and is never published to the site).
- Update the article count (`xNN`) at the top of this file.
