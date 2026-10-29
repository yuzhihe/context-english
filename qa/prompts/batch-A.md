# 任务：大批量排查并直接修改 Context English 第 01、02、03 篇

仓库：/workspace/ce-qa ，分支 qa/content-accuracy。英语阅读学习站（中文母语者）。同一 Gemini 3.8 Flash High 会话内：排查 → 自行审定 → 直接改 HTML。不要只出清单。

## 范围（仅这些 HTML，可只读 content.json 对应键）
- articles/01/index.html
- articles/02/index.html
- articles/03/index.html
只读：backend/content.json 的 "01" "02" "03"。禁止写入 backend/content.json、sentences/index.html、其他文章、音频、master。

## 规则
a. 词条默认教学设计；查用法与句子自然度，不查该不该教。少见/偏难不算错。
b. 例句数量与难度不进清单。
c. 音标美式；除 ɜːr 外不加长音符号。
九维：1英文 2编织译文 3释义 4音标 5卡片 6例句 7事实文化 8一致 9双份同步。
严重度 A/B/C。AI 生成内容从严。
音标若仅重音/次重音位置错：记入 issues 并 defer_to_ipa_pass=true，本批不改正文音标。音素错/缺音标本批要改。
词条本身有问题时：正文与词条释义一起改。
改 vocab span 时同步 data-pronunciation、data-tooltip、data-definition、aria-label、可见文本。

## 对 content.json 的同步
不要改 backend/content.json。把改动写入 qa/batch-A/content-patches.json，按文章编号分区；parts[].partIndex；可含 paragraphs、weaveParagraphs（纯文本）、terms（op=upsert）、studyBlocks。

## 必须输出到 qa/batch-A/
1. issues.json（含 verdict 确认/驳回/调整；defer 条目保留）
2. issues.md（中文；每篇计数；样例：原文 → 改后（一句理由））
3. content-patches.json
4. fix-result.json（status: applied|skipped|deferred|blocked）
5. fix-result.md
三篇都改完并写齐文件后再结束。不要 commit。
