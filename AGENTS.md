# Context English (`ce`) — Project Rules

## 跨工具接续 · Context English 2.0

- 新会话先看 `项目进度.md`，有重要进展或反馈时顺手自动更新，无需用户提醒。当前是全站前端改版，按批次验收；接手先看工作区差异，未提交的照片、脚本和设计也是在做的项目，勿重置。
- 设计基线、四批范围、动效与控件约定见 `docs/edition-audit.md`。用户认可的是 Tanaka 的整列摄影运动和氛围，拒绝书架、简化动效、零散无反馈的文字链接、泛滥的胶囊。功能保留不等于保留旧 UI。
- 在 `context-english/` 运行 `python -m http.server 8175 --bind 127.0.0.1`。`tools/` 放可复用的改版核对工具，原 `scripts/`、`checks/` 继续按原路径使用。Chrome 可用，Python Playwright 需选 `channel="chrome"`；Node Playwright 与浏览器路径参见 `checks/README.md`。

## Architecture & Deployment
- Static site: `index.html`, `sentences/index.html`, `favorites/index.html`, `articles/NN/index.html` (x25), `app.js`, `services.js`, `reading-modes.js`, `runtime-config.js`, `styles.css`, `services.css`, `audio/`.
- Backend (`backend/`, Lambda `context-english-api`) lives behind `window.CONTEXT_CONFIG.apiBase` (`runtime-config.js`) and deploys automatically on `master` via `.github/workflows/deploy-backend.yml`.
- **Production auto-deploy**: pushing or merging to `master` deploys to `https://ce.zyulux.com` (AWS Amplify). Never push to `origin`, merge to `master`, or modify AWS resources unless the owner explicitly asks in the current turn. Always pass `--no-pager` to `git` commands.
- **Publishing (`amplify.yml`)**: Amplify copies an explicit allowlist into `dist/`. Add any new top-level file or folder intended for production to `amplify.yml` or it will not ship. (`scripts/`, `data/`, `checks/`, `docs/`, `AGENTS.md` are never published.)
- **Backend & hooks**: only change `backend/` or `runtime-config.js` when the task covers it; preserve DOM IDs and JS hooks that other pages or scripts rely on.

## Core Behaviours (Must Not Regress)
- **Word popover**:
  - Desktop (`(hover: hover) and (pointer: fine)`): hovering a `.vocab` word (`140ms`) opens an unpinned card; clicking a word opens the card immediately if closed (unpinned) and plays pronunciation unconditionally (re-clicking replays audio instead of closing); moving the pointer off the word and card closes the card (`110ms`) without stopping in-progress audio; dragging across a word selects text and closes any hover card.
  - Mobile / touch & keyboard: tapping or pressing Enter/Space pins the card; while a pinned card is open, any tap outside it (another vocab word included) only closes it and the next tap opens the other word. Tapping 发音 / 收藏 inside the card never closes it.
- **Inline wrapping**: long vocab phrases wrap inline like body text.
- **Features**: keep 3-mode theme switcher (`跟随系统` default / `浅色` / `深色`, live `prefers-color-scheme` sync, header popover + settings segments), swipe-to-close drawers/sheets, reversed overlay close animations, settings (mobile-only `自动发音` hidden on desktop fine-pointer devices), login/account sync, AI panel, reading modes, table of contents, favorites (`生词本`), sentences search, reading progress, font size, and the 404 fallback inside `index.html`.
- **Conventions & layout**: Act numbers use Arabic numerals (`第5幕`); the article opener and sticky reading header display two-digit act numbers (01–25) with the accessible 第1幕 label. Part numbers and the dock counter also use two digits. Breakpoint: desktop `>=1024px`, mobile `<=1023px`. Zero horizontal overflow at mobile (`360`/`390`) and desktop (`1440`) widths in both themes.

## Content Updates
- When adding new acts (`articles/NN/`), follow [docs/adding-acts.md](docs/adding-acts.md).

## Local Tooling (Windows)
- Use Windows-compatible commands in PowerShell (`node`, `python`, `git --no-pager`) and Antigravity's built-in browser/preview tools for verification.
