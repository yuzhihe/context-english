# 任务：排查并直接修改 Context English 第 06、07、08、09 篇

仓库：/workspace/ce-qa ，分支 qa/content-accuracy。面向中文母语者的英语阅读站。
**同一 Gemini 3.8 Flash High 会话内**：排查 → 自行审定（确认/驳回/调整）→ 直接改 HTML。不要另开会话，不要只出清单就停。

## 范围（仅这些文件可写）
- articles/06/index.html
- articles/07/index.html
- articles/08/index.html
- articles/09/index.html
只读参考：backend/content.json 键 "06"–"09"；可用 qa/excerpt-06.json 等摘录（若存在）。
**禁止写**：backend/content.json、sentences/index.html、其他文章、音频、master、生产。
**不要 commit。**

## 三条硬规则
a. 词条默认教学设计。查「词在句中用得对不对、句子自然不自然」，不是「该不该教」。少见/偏难 ≠ 错。
b. 例句多少、难度高低属产品规划，不进清单。
c. 音标美式；除 `ɜːr` 外不加长音符号 `ː`。

## 九维 + 严重度
1 英文 2 编织译文 3 释义 4 音标 5 卡片 6 例句（非数量/难度） 7 事实文化 8 一致 9 HTML↔content.json 共有字段
A 必须改 / B 建议改 / C 格式。AI 生成内容从严。

## 音标策略
- 仅重音/次重音位置可疑：记 issues，`defer_to_ipa_pass=true`，**本批不改这些音标**。
- 音素错、缺音标、明显错误：本批改，并同步 data-pronunciation / data-tooltip / data-pronunciation-label / aria-label。

## 修改规则
- 词条本身有问题：正文用词 + 词条释义一起改。
- 改 vocab span 时同步相关 data-* 与可见文本。
- 对 content.json 的同步：写入 `qa/batch-B/content-patches.json`（键 "06"–"09"），格式：
```json
{
  "06": {
    "parts": [
      {
        "partIndex": 0,
        "paragraphs": { "0": "改后英文整段" },
        "weaveParagraphs": { "0": "改后编织纯文本" },
        "terms": [ { "term": "word", "definition": "新释义", "op": "upsert" } ],
        "studyBlocks": [ { "matchHint": "原文片段", "replaceFields": {"body": "..."} } ]
      }
    ]
  }
}
```

## 必须输出到 qa/batch-B/
1. issues.json（每条含 id, article, dimension, severity, location, original, final_fix, reason, verdict=确认|驳回|调整；defer 保留）
2. issues.md（中文；每篇计数；样例：原文 → 改后（一句理由））
3. content-patches.json
4. fix-result.json（applied/skipped/deferred/blocked 计数与明细）
5. fix-result.md

四篇都改完并写齐文件后，在终端打印一行：`DONE-BATCH-B`。质量优先于速度。
