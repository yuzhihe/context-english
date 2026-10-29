# 任务：审阅 Context English 第 ART 篇排查清单（只审阅，不改网站内容）

你在 `/workspace/ce-qa`，分支 `qa/content-accuracy`。这是一个**新会话**。上一会话用 Gemini 3.8 Flash 对第 ART 篇做了排查，只出了清单。现在请你逐条确认或驳回，并可补充明显漏网问题。禁止修改 articles/、backend/、sentences/ 下任何文件。

## 必读
- 排查结果：`qa/ART/flash-issues.json`、`qa/ART/flash-uncertain.json`、`qa/ART/flash-issues.md`
- 原文：`articles/ART/index.html`、`backend/content.json` 键 `"ART"`
- 涉及例句时对照 `sentences/index.html`

## 审阅规则（与排查相同）
a. 词条默认教学设计；查用法与句子自然度，不查「该不该教」。少见/偏难 ≠ 错。
b. 例句多少、难度属于产品规划，不进清单；若排查误记了，驳回。
c. 音标美式；除 ɜːr 外不加 ː。若 suggested_fix 多加了 ː，在 final_fix 里去掉。
d. 仅重音符号位置问题可保留但标 `defer_to_ipa_pass: true`（留给全站音标集中处理）。
e. 内容按 AI 生成从严查；但不要把教学选词当语病。

## 对每条排查结果给出
`verdict`: 确认 | 驳回 | 改法调整
`severity`: 确认/调整后的 A|B|C（驳回可空）
`final_fix`: 确认或调整后的改法（驳回可空）
`reason`: 简短中文理由
保留原 `id/location/original/dimension/sync_note/defer_to_ipa_pass`

## 输出
1. `qa/ART/reviewed.json`：数组，含原条目审阅结果 + 你新增的漏网（id 用 O001…，verdict=新增）
2. `qa/ART/reviewed.md`：中文摘要——确认/驳回/调整/新增各多少；A/B/C；每类 1 个样例；哪些 defer 给音标通改
3. `qa/ART/to-fix.json`：仅包含需要改的条目（确认+改法调整+新增，且非驳回；架构类无法改的标 skip_edit）。IPA 仅重音且 defer_to_ipa_pass=true 的条目**不要**放进 to-fix（留给全站音标通改），但要在 reviewed.md 里统计数量。

不要 commit。写完三个文件后结束。
