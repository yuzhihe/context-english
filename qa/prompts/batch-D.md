# 任务：大批量排查并直接修改 Context English 第 14、15、16、17 篇

仓库：/workspace/ce-qa ，分支 qa/content-accuracy。同一 Gemini 3.8 Flash High 会话：排查→自行审定→直接改 HTML。

## 范围
- articles/14/index.html
- articles/15/index.html
- articles/16/index.html
- articles/17/index.html
禁止写：backend/content.json、sentences/index.html、其他文章、音频、master。

## 规则
同批 C：三条硬规则；九维；A/B/C；词条问题连正文改；仅重音位置 defer_to_ipa_pass；音素错/缺音标本批改。

## 输出到 qa/batch-D/
issues.json、issues.md、content-patches.json、fix-result.json、fix-result.md
不要 commit。
