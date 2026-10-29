# 任务：大批量排查并直接修改 Context English 第 04、05、12、13 篇

仓库：/workspace/ce-qa ，分支 qa/content-accuracy。同一 Gemini 3.8 Flash High 会话：排查→自行审定→直接改 HTML。

## 范围（仅这些 HTML；只读 content.json 对应键）
- articles/04/index.html
- articles/05/index.html
- articles/12/index.html
- articles/13/index.html
禁止写：backend/content.json、sentences/index.html、其他文章、音频、master。

## 规则
a. 词条默认教学设计；查用法与句子自然度。少见/偏难不算错。
b. 例句数量与难度不进清单。
c. 音标美式；除 ɜːr 外不加长音符号。
九维 1–9；严重度 A/B/C；AI 内容从严。
仅重音/次重音位置错：记 issues 并 defer_to_ipa_pass=true，本批不改这些音标。音素错/缺音标本批改。
词条问题：正文+词条一起改。改 vocab span 同步 data-pronunciation/tooltip/definition/aria-label。

## content.json 同步
写入 qa/batch-C/content-patches.json（不要改 backend/content.json）。

## 输出到 qa/batch-C/
issues.json、issues.md、content-patches.json、fix-result.json、fix-result.md
四篇都完成再结束。不要 commit。
