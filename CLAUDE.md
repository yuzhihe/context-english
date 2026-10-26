# Standing rules for this repo (read every run)
Static site: index.html, sentences/index.html, articles/NN/index.html (x23), app.js, services.js, reading-modes.js, styles.css, services.css.
Spec: tests-dev/BRIEF.md (hard rules + step 5 "Redesign" items). Do the task you are given; do NOT re-review the whole project.

## Process
- NEVER use the Read tool on .png/.jpg/any image — the API rejects the run. Verify with DOM, computed-style and bounding-box assertions.
- Never run commands that wait for stdin (no interactive prompts, no `cat` without file, no pagers; use `git --no-pager`).
- No git commit/tag/push, no deploy, no AWS, no network except localhost.
- Tests (OLD rule, superseded by 'Testing rule' below): serve root `python3 -m http.server 8811` in background (reuse if already up), then
  `NODE_PATH=/tmp/pw/node_modules node tests-dev/qa.js` and `node tests-dev/static-check.js`. Keep ALL existing checks passing.
- Same markup edit across 23 article pages → small python script, verify every file changed.
- Don't change network/API calls, runtime-config.js, backend URLs, or ids/JS hooks other code depends on (adding classes is OK).
- End with a short report: files changed, what was done, final qa PASS/FAIL count.

## Design hard rules (owner's, non-negotiable)
- Serif (Newsreader / Noto Serif SC) only for article body text and article/content titles. Never on buttons, labels, nav, dialogs, forms, UI.
- UI font: var(--font-ui); weights 400/560/650.
- No UI subtext (small grey explanatory lines under buttons/titles).
- No icons inside tinted squares/circles.
- No light-fill + outline buttons; no borders on buttons. All controls rounded (pills radius 999), never square.
  Allowed radii: 8,10,12,14,16,20,24,999,50%.
- No 1px hairline dividers / border-top/bottom/left separators; use whitespace or soft bands.
- No scroll hints. No ↗ arrows anywhere. Low-saturation token colors only.
- No horizontal overflow at 360, 390, 1440 widths.
- Closing an overlay reverses its opening animation.
- Keep all features working (theme toggle View Transition 750ms, drawer swipe, settings, auth, AI panel, word popover, reading modes, TOC, sentences search, progress, font size).

## spec-v2 phase (2026-10-26) — read before every task
- Source of truth: /workspace/design-specs/ce/spec-v2.md (section D = decisions). Bugs: /workspace/design-specs/ce/bugs-20261026.md (CE-01..CE-19). Acceptance: /workspace/design-specs/ce/tasks-v1.md + spec-v2 §E.
- Stable reference copy (what "回到稳定版" means): /workspace/ce-old (read-only; never edit). Diff markup/CSS/JS against it when restoring structure.
- Direction: every STRUCTURAL item reverts to stable-version behaviour (position, form, flow); only visuals use the new tokens/components.
- Brand wordmark (.site-name, .footer-wordmark) is exempt from the no-serif rule: it must match /workspace/ce-old exactly.
- Act numbers everywhere = Chinese numerals 「第五幕」「第二十三幕」. Two-digit "01"/"02/03" only for Part numbers in outlines and dock counter.
- Mobile theme-toggle placement is PENDING the owner's decision: build option A (mobile: only in settings popover; desktop ≥1024: header button). Gate it with ONE CSS rule/class (e.g. `.theme-btn` hidden ≤1023px) commented `/* MOBILE-THEME-OPTION: A */` so it is a one-line switch.
- Breakpoint: desktop ≥1024px, mobile ≤1023px.
- Do only the task you're given; don't re-audit earlier tasks. Add qa.js checks only for items in your task.

## Testing rule (owner, 2026-10-26 19:18) — overrides anything above
- Within a task: make ALL the edits first. Do NOT run tests after each edit.
- At the end of the task run ONE targeted check covering only the changed areas: a small focused Playwright script in /tmp (NODE_PATH=/tmp/pw/node_modules, server on :8811), wrapped in `timeout 120`. Plus `node tests-dev/static-check.js`.
- NEVER run the full tests-dev/qa.js inside a task. You may ADD checks to qa.js for your items, but don't run it; Orion runs the full suite once at the end.
