# 任务：排查并直接修改 Context English Batch-F

工作目录：/workspace/ce-qa ，分支 qa/content-accuracy。
模型：Gemini 3.8 Flash High。同一会话：先排查自审，再直接改文件。不要 commit。不要 git push。不要碰 master。

## 范围（全部要做）
1. articles/21/index.html
2. articles/22/index.html
3. articles/23/index.html
4. sentences/index.html（明显错误的例句内容与界面文案；例句数量/难度不改）
5. 界面文案抽查并改明显错误：
   - index.html
   - app.js
   - services.js
   - reading-modes.js
   - favorites/index.html

禁止写：backend/content.json、articles/01–20、音频文件、其他分支。

## 第一步（立刻）
1. 读 qa/batch-F/excerpt-21.json、excerpt-22.json、excerpt-23.json（已抽成 ⟦term|释义|ipa⟧）。
2. 必要时再打开对应 HTML / sentences / UI 文件核对上下文。
3. mkdir -p qa/batch-F
4. 先把问题写入 qa/batch-F/issues.json（数组）。每条含：id, art（或 "sentences"/"ui"）, severity(A|B|C), dimension, location, original, fix, reason。
5. 然后改对应 HTML/JS。

## 规则（硬）
a. 词条默认教学设计；查「词在句中用得对不对、句子自然不自然」，不查「该不该教这个词」。少见/偏难不算错。
b. 例句多少、难度高低属于产品规划，不进清单。
c. 音标美式；除 ɜːr 以外不加长音符号 ː。重音位置问题记 severity 并标 defer_to_ipa_pass，本批不改重音；音素错/缺音标本批改。
d. 词条本身有问题：正文 span 文本和 data-term/data-definition（及 tooltip 里的释义）一起改。
e. 内容为 AI 生成，从严查。
f. 九维参考：英文语法/用词、编织中文、英中对应、词条释义、音标音素、教学痕迹/元话语、一致性（大小写/拼写）、HTML 属性同步、界面文案。

## 改文件注意
- 保留 data-audio 等属性；只改需要改的文本/定义/音素。
- 英文段（original-story）与 weave 段同步。
- 不要整文件重写；用精确替换。
- UI 文案只改明显错别字、不通顺、误导；不要改产品结构/功能文案风格大改。

## 收尾输出（全部写到 qa/batch-F/）
- issues.json / issues.md
- content-patches.json（按文章键 "21"/"22"/"23"；含 terms upsert、paragraphs/weaveParagraphs；sentences/ui 问题记在 issues，HTML/JS 直接改）
- fix-result.json / fix-result.md（applied 列表，含原文→改后）
最后一行单独打印：DONE-BATCH-F
