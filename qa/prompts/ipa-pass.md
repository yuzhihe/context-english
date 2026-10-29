# 任务：全站音标重音位置集中确认并修改

仓库：/workspace/ce-qa ，分支 qa/content-accuracy。扫描结果在 qa/ipa/stress-scan.json（约 251 条可疑重音，文章 01–19）。

同一 Gemini 3.8 Flash High 会话：逐条（可按文章分组）确认对错；确认后直接改 articles/*/index.html 里对应 vocab 的 data-pronunciation、data-tooltip、aria-label。美式音标；除 ɜːr 外不加 ː。

不要改 backend/content.json（音标本就不在 JSON）。不要改非音标正文。不要 commit。

## 输出到 qa/ipa/
1. decisions.json：每条 article,term,old,new,verdict(confirm|reject|adjust),reason
2. fix-result.md：改了多少、驳回多少；样例原文→改后
若某条拿不准，verdict=reject 并保持原样。
