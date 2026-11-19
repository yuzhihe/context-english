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
