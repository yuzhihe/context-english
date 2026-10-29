# 任务：按已确认清单修改 Context English 第 10 篇（只改清单里的条目）

你在仓库 `/workspace/ce-qa`，分支 `qa/content-accuracy`。这是面向中文母语者的英语阅读学习站。第 10 篇（Law and Public Life）的问题清单已经过排查和复核，现在只按确认结果改内容，不要顺手改别的。

## 必读文件
- 待改清单：`qa/10/to-fix.json`（权威）和 `qa/10/to-fix.md`（可读版）
- 文章页：`articles/10/index.html`
- 后台数据：`backend/content.json` 键 `"10"`
- 涉及例句时：`sentences/index.html`

## 必须遵守
1. **只改清单里的条目。** `skip_edit: true` 的条目（F044、F045）只记入结果、不要改文件、不要改 schema。
2. **两边同步：** 凡是 `articles/10/index.html` 与 `backend/content.json` 共有的字段（英文段落、编织译文、词条 term/definition、学习卡片文案），两边一起改。改完后自查两边共有文字一致。
3. HTML 词条是 `<span class="vocab" …>`：改音标时同步更新 `data-pronunciation`、`data-tooltip`、`aria-label` 里对应的音标；改释义时同步 `data-definition`、`data-tooltip`、`aria-label`；改词头时同步 `data-term` 和 span 可见文本。同一词条在编织译文和英文段可能各出现一次，两处都要改。
4. 音标写法：美式；除 `ɜːr` 以外不要加长音符号 `ː`。清单里的 `final_fix` 已按此处理，照做即可。
5. 问题出在词条本身时：正文用词和词条/释义一起改（见清单里的联动说明，如 Jewish people、bounce off、i made it up）。
6. 不要改音频文件名 `data-audio`；不要合并到 master；不要部署生产。
7. 不要重新排查、不要扩大范围到其他文章。

## 改法说明
- 每条以 `final_fix` 为准。若 `final_fix` 给了两种可选写法，选更贴切、改动更小的一种，并在结果里写明选了哪一种。
- `改法调整` / `新增` 的条目同样按 `final_fix` 执行。
- 若某处原文已经与 `final_fix` 一致（被人改过），跳过并在结果里注明。
- 若发现 `final_fix` 无法安全落地（会破坏 HTML 结构或明显写错），不要硬改，记入 `blocked`，说明原因。

## 完成后必须写出
1. `qa/10/fix-result.json`：数组，每条含 `id`, `status`（applied|skipped|blocked）, `files_touched`（路径列表）, `before`（改前摘录，≤120字）, `after`（改后摘录，≤120字）, `note`（可选）
2. `qa/10/fix-result.md`：中文简述——改了多少条、跳过多少、卡住多少；按维度各举 1 个「原文 → 改后（一句理由）」样例；是否已同步 content.json。
3. 用 git 查看 diff 自检：`articles/10/index.html`、`backend/content.json`、以及若改了则 `sentences/index.html`。不要 commit（由人提交）。

开始修改。改完确认 fix-result 两个文件都写好再结束。
