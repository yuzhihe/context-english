# 任务：排查并直接修改 Context English 第 04、05、12、13 篇

仓库：/workspace/ce-qa ，分支 qa/content-accuracy。面向中文母语者的英语阅读站。
**同一 Gemini 3.8 Flash High 会话内**：排查 → 自行审定（确认/驳回/调整）→ 直接改 HTML。不要另开会话，不要只出清单就停。

## 范围（仅这些文件可写）
- articles/04/index.html
- articles/05/index.html
- articles/12/index.html
- articles/13/index.html
只读参考：backend/content.json 键 "04","05","12","13"；可用 qa/excerpt-*.json。
**禁止写**：backend/content.json、sentences/index.html、其他文章（尤其 06–09 另一路在改）、音频、master、生产。
**不要 commit。**

## 三条硬规则
a. 词条默认教学设计。查用法与句子自然度，不是「该不该教」。少见/偏难 ≠ 错。
b. 例句数量与难度不进清单。
c. 音标美式；除 `ɜːr` 外不加长音符号 `ː`。

## 九维 + 严重度
1 英文 2 编织译文 3 释义 4 音标 5 卡片 6 例句（非数量/难度） 7 事实文化 8 一致 9 HTML↔content.json
A 必须改 / B 建议改 / C 格式。AI 生成内容从严。

## 音标策略
- 仅重音/次重音位置可疑：记 issues，`defer_to_ipa_pass=true`，本批不改这些音标。
- 音素错、缺音标、明显错误：本批改，并同步 data-pronunciation / tooltip / pronunciation-label / aria-label。

## 修改规则
- 词条本身有问题：正文 + 词条一起改。
- 改 vocab span 同步相关 data-*。
- content.json 同步写入 `qa/batch-C/content-patches.json`（键 "04","05","12","13"），parts[].partIndex；可含 paragraphs、weaveParagraphs、terms、studyBlocks。

## 必须输出到 qa/batch-C/
1. issues.json
2. issues.md（中文；每篇计数；样例：原文 → 改后（一句理由））
3. content-patches.json
4. fix-result.json
5. fix-result.md

四篇都改完并写齐文件后，打印：`DONE-BATCH-C`。质量优先于速度。
