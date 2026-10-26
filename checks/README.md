# Frontend review v2 checks

Baseline: `6a1f099971bce8040726f98bada8a2d0df7ab440`.

Serve the checkout at `http://127.0.0.1:8811` with Python's HTTP server. With Playwright installed and Chromium available, run:

```sh
timeout 120 node checks/frontend-review-v2.cjs
node checks/frontend-review-v2-static.cjs
timeout 30 node checks/frontend-review-v2-hitareas.cjs
```

Set `NODE_PATH` if Playwright is installed outside this checkout. Set `CHROMIUM_PATH` to a Chromium executable when it is not `/usr/bin/chromium`. The static check reads the baseline with `git show`; for an exported source snapshot, set `CE_BASE_DIR` to an unchanged baseline directory instead.

The browser check blocks external requests and mocks account/AI responses. It covers 390px and 1440px in light/dark themes, sheet drag cancellation and dismissal, focus restoration, scope clearing, stop/timeout, reading-mode fallback, display persistence, precise local usage anchors, initial/delayed resume, four-second hint expiration and the 1024px breakpoint. Long API timers are accelerated only in the timeout-specific test fixture.

The static check verifies identical shared markup across 23 articles, unchanged article content/usage bands and brand markup, unchanged backend configuration, titles, syntax and breakpoint cleanup.

The upstream snapshot does not contain the `tests-dev/static-check.js` referenced by `CLAUDE.md`; `checks/frontend-review-v2-static.cjs` provides the targeted replacement. The full upstream QA suite was not run. Real mobile keyboard behavior, physical touch gestures and production backend behavior require separate acceptance testing.

Issue 23: A− / A / A+ retain their existing spacing and visual size; their hit areas are now transparently extended to at least 44×44 (the middle button A flanked between them is exempt in width; adjacent buttons do not overlap). Other setting hit-area extensions are transparent. Content titles keep their serif fonts; navigation/controls use the UI font, and brand fonts remain unchanged.

Precise usage-block/mode anchors are kept in account-scoped localStorage, separate from the existing cloud `{part, paragraph, updatedAt}` contract. The cloud payload remains backward compatible. The four display preferences remain local; revealed exercise answers stay in memory for the current page visit.

The hit-area check measures transparent extensions and minimum 4px spacing at both widths in both themes.
