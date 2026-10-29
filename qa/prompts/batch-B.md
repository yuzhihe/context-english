# 任务：大批量排查并直接修改 Context English 第 06–09、11 篇

你在 `/workspace/ce-qa`，分支 `qa/content-accuracy`。面向中文母语者的英语阅读站。

## 本批范围（仅这些）
- articles/06/index.html（The Medical Mystery）
- articles/07/index.html（The Product Lab）
- articles/08/index.html（Campus and Community）
- articles/09/index.html（Technology, Ethics and Media）
- articles/11/index.html（The Dirty Data Cleanup）
- 只读参考：`backend/content.json` 键 "06"–"09","11"（不要写这个文件）
- **不要碰** articles/10（另一路正在改）

## 模型与流程
本会话用 Gemini 3.8 Flash High。在**同一会话**内：先排查、自行审定（确认/驳回/调整），然后直接按审定结果修改。不要另开会话，不要只出清单就停。

## 三条硬规则
a. 标成词条的词默认是教学设计。查「词在句中用得对不对、句子自然不自然」，不是「该不该教这个词」。少见/偏难 ≠ 错误。
b. 例句多少、难度高低属于产品规划，不进清单。
c. 音标沿用全站美式写法：除 `ɜːr` 以外不加长音符号 `ː`。

## 九类维度
1 英文本身 2 中文编织译文 3 词条释义 4 音标 5 学习卡片 6 例句（仅本批相关且非数量/难度） 7 事实与文化 8 一致性 9 HTML与content.json共有字段同步

## 严重程度
A 错误必须改 / B 不地道建议改 / C 格式可改。内容按 AI 生成从严查。

## 音标重音（本批策略）
仅「重音/次重音符号放错位置」：记入 issues 并标 defer_to_ipa_pass=true，**本批不要改这些音标**（全站另路集中改）。
元音音质错、缺音标、音素明显错：本批正常改正。

## 修改规则
- 问题在词条本身：正文用词 + 词条/释义一起改。
- HTML `<span class="vocab">`：改音标同步 data-pronunciation / data-tooltip / aria-label；改释义同步 data-definition 等；同一词条编织段与英文段都要改。
- **禁止**修改 `backend/content.json`（多路并行会冲突）。把对该键需要同步的字段写入本批的 `content-patches.json`（见下）。
- **禁止**修改 `sentences/index.html`、其他未分配文章、master、生产部署、音频文件。
- 不要 commit。

## content-patches.json 格式
```json
{
  "01": {
    "parts": [
      {
        "partIndex": 0,
        "paragraphs": { "0": "整段改后英文..." },
        "weaveParagraphs": { "0": "整段改后编织纯文本..." },
        "terms": [ { "term": "word", "definition": "新释义", "op": "upsert" } ],
        "studyBlocks": [ { "matchHint": "原卡片标题或原文片段", "replaceFields": {"body": "..."} } ]
      }
    ]
  }
}
```
只写有改动的字段。term 用 upsert（按 term 名匹配替换 definition；若改 term 名则带 oldTerm）。

## 输出目录 `qa/batch-B/`
1. `issues.json`
2. `issues.md`
3. `content-patches.json`
4. `fix-result.json`
5. `fix-result.md`

字段要求同批 A。先读各篇 HTML 与 content.json 对应键，排查→审定→改 HTML→写补丁与结果。本批五篇都处理完再结束。
