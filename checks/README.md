# Frontend review v2 checks

Baseline: `6a1f099971bce8040726f98bada8a2d0df7ab440`.

For the photographic edition, use the pre-redesign checkout (`$env:CE_BASE_REF='3f4136d'` in PowerShell) if the older history is unavailable. Clear `CE_BASE_DIR` first; an exported snapshot overrides the Git ref. The homepage comparison permits only the early `@view-transition` opt-in and nonblocking font loading.

Serve the checkout at `http://127.0.0.1:8811` with Python's HTTP server. With Playwright installed and Chromium available, run:

```sh
timeout 120 node checks/frontend-review-v2.cjs
node checks/frontend-review-v2-static.cjs
timeout 30 node checks/frontend-review-v2-hitareas.cjs
```

Set `NODE_PATH` if Playwright is installed outside this checkout. Set `CHROMIUM_PATH` to a Chromium executable when it is not `/usr/bin/chromium`. The static check reads the baseline with `git show`; for an exported source snapshot, set `CE_BASE_DIR` to an unchanged baseline directory instead.

The browser check blocks external requests and mocks account/AI responses. It covers 390px and 1440px in light/dark themes, sheet drag cancellation and dismissal, focus restoration, scope clearing, stop/timeout, reading-mode fallback, display persistence, precise local usage anchors, initial/delayed resume, four-second hint expiration and the 1024px breakpoint. Long API timers are accelerated only in the timeout-specific test fixture.

The static check verifies identical shared markup across 25 articles, unchanged source text and usage bands, numbered usage notes and shared branding, unchanged backend configuration, titles, syntax and breakpoint cleanup.

The upstream snapshot does not contain the `tests-dev/static-check.js` referenced by `CLAUDE.md`; `checks/frontend-review-v2-static.cjs` provides the targeted replacement. The full upstream QA suite was not run. Real mobile keyboard behavior, physical touch gestures and production backend behavior require separate acceptance testing.

Issue 23: Decrease, reset and increase use visible targets of at least 44×44. The test checks that all three fit inside the popover. `tools/collections_check.py` also checks all ten steps, limits, reload, reset and chapter position.

Precise usage-block/mode anchors are kept in account-scoped localStorage, separate from the existing cloud `{part, paragraph, updatedAt}` contract. The cloud payload remains backward compatible. The four display preferences remain local; revealed exercise answers stay in memory for the current page visit.

The hit-area check measures transparent extensions and minimum 4px spacing at both widths in both themes.

## Reader header and scroll regression

```sh
CHROMIUM_PATH=/path/to/chromium node checks/reader-scroll.cjs
```

This check serves repository files through Playwright request routing; no HTTP server,
production API or external font access is needed. It covers 360/390/1023/1024/1440px
in both themes, stopping at the header threshold, small reverse scrolls, stable
document geometry, stationary header controls and a visible act number, accessible
links, progress, outlines, reading mode and font-size changes, visible theme
controls, settings anchoring, library and word cards, all 25 articles, reduced
motion, viewport resizing and shared non-article pages. Set `CE_SOURCE_DIR` to an
unchanged checkout to verify that the regression test fails on the old header.

`frontend-review-v2.cjs` checks the three theme segments and current size controls.

