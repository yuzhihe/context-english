# Batch-C 修改结果（04、05、12、13）

合计 68：{'applied': 15, 'deferred': 53}

## 已应用样例
- ISSUE-04-001: 单音节词条 sparge 缺失主重音符号，导致音标格式与其他词条不一致，悬浮提示与读音标注不规范，本批次予以补齐。
- ISSUE-04-002: 多词短语 sparge water 首词缺失重音，且读音标签误标为单项“美音”，应修正为“美式逐词读音”并补齐重音。
- ISSUE-04-003: 英文段末尾包含 "The city manifested its unique charm, a blend of industrial history and modern revival."，纯译文已完整翻译，但编织译文末句被截断丢失，遗漏了本单元重点搭配 manifest unique charm 的承载句；本批予以补齐。
- ISSUE-04-004: 英文原文为 "where a teller exchanged our cash and handed us a crisp banknote"（柜员为我们兑换现金并递给我们崭新钞票），纯译文机械直译颠倒了交易收付方向（译为“用钞票付给柜员”），属于明显翻译错误，予以更正。
- ISSUE-04-005: 全文为过去时叙事（studied, hoped, drove, decided），and 后直接接动词原形 bounce 构成时态冲突语法错误；改为目的不定式 to bounce ideas off 既保留词条原形，又使英语语法自然严密。
- ISSUE-04-006: 语境为 "a quaint workshop that served as a showcase for local art"（展示当地艺术的古朴工坊），释义为工业“车间”不合文境且与译文脱节；调整为“工坊/手工作坊”。
- ISSUE-04-007: 原文为 "exit ramp"（高速出口匝道），同段已将 gradient 释义为“斜坡”，两词均释为“斜坡”产生歧义且不精确；调整为“匝道/坡道”。
- ISSUE-05-001: 前半句“除了标准课程”与后半句“other than 标准课业”在同一分句中机械复述，语义重复；将前半句调整为“在常规课业之外”，衔接自然通顺。
- ISSUE-12-001: 英文短语 ahead of 末尾的介词 of 悬空于句末无宾语（其宾语被提前），语法不通；调整为“挪到了 ahead of 原定周五的精美演示之前”，使介词宾语紧随短语。
- ISSUE-12-002: 英文介词短语 in close proximity to 末尾的 to 悬空无宾语（充电器被前置），破坏语序；调整为介词宾语紧随短语，表达自然规范。
- ISSUE-12-003: identifiable 为形容词（可识别的），中文“被”字不能直接接英文形容词（“被 identifiable”属于生硬中英夹杂语病）；改为“才是 identifiable 的”。
- ISSUE-12-004: generative adversarial networks 在限定词 Their 之后为普通技术名词短语，句中首字母不应大写；正文与词条同步统一为小写规范。
- ISSUE-13-001: hot take 为普通名词词组，非专有名词，在句中不应首字母大写；词条与正文同步统一为小写 hot take。
- ISSUE-13-002: 编织译文插入词条时漏掉了“这种博”或“吸引”，遗留了无动词搭配的残缺碎片“Hot take眼球的仓促评论”，语意不通；予以修正并补齐中英文字符间距。
- ISSUE-13-003: content-patches.json 中通过 upsert 将 oldTerm "Hot take" 更新为 "hot take"，与正文保持完全一致。

## Deferred（音标重音，交全站 IPA 路）
共 53 条，见 issues.json defer_to_ipa_pass=true。

HTML：articles/04、05、12、13/index.html 已改；content.json 补丁在 qa/batch-C/content-patches.json（待合并）。
