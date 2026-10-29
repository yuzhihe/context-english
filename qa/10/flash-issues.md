# Context English 第 10 篇内容准确性排查清单（试点报告）

> **检查范围**：`articles/10/index.html`（页面展示）、`backend/content.json`（键 `"10"`）、`sentences/index.html`（`data-act="10"`）
> **排查对象**：第 10 篇《Law and Public Life》（法律危机与公共生活，共 2 个 Part）
> **基准口径**：从严排查，区分严重程度（A: 严重错误 / B: 不地道或歧义 / C: 风格体例瑕疵），存疑单列。

## 一、排查总体概览

- **确定性问题总数**：46 项（A 级：16 项，B 级：19 项，C 级：11 项）
- **待裁决存疑条目**：3 项（涉及叙事逻辑设计意图、科普提示词去留、例句库产品定位）
- **突出系统性问题**：
  1. **音标音节与重音切分算法存在系统性缺陷**：多词在鼻音 `/n/` 前缀处发生重音符号错位（如 `ˌɪˈnfɔrmd`、`əˈngɔdli`），且复合词切分点错位；
  2. **双端数据源架构脱节**：`content.json` 严重缺失全部音标、音频引用与完整段落翻译；
  3. **典型 AI 提示词与元语言渗漏**：正文叙事中残留词汇学习指令腔（如 `introduced the informal pattern bounce off`）。

## 二、按维度排查清单

### 维度 1：英文本身（拼写、语法、标点、地道度、AI腔）

*排查英文原文中的拼写、标点、语法规范性，识别生硬机械的 AI 提示词残留或语体冲突。*

#### F001 **[A 级]** 英文第一人称代词 I 必须大写，且引述短信原话在逗号后缺少规范的引号。

- **具体位置**：`articles/10/index.html: Part 1, paragraph 1 (line 52) & backend/content.json: "10".parts[0].paragraphs[0]`
- **原文摘录**：
  > When the producer was asked about a fabricated quotation, he admitted in a message, i made it up.
- **修改建议**：
  ```text
  When the producer was asked about a fabricated quotation, he admitted in a message, "I made it up."
  ```
- **问题分析**：英文第一人称代词 I 必须大写，且引述短信原话在逗号后缺少规范的引号。
- **同步说明**：articles/10/index.html (line 52) 与 backend/content.json ("10".parts[0].paragraphs[0]) 需同步修改。

#### F002 **[B 级]** fellowship 指研修项目或奖学金身份，并非物理地点或连线平台，joined from an international media fellowship 属于概念混淆的不地道搭配。

- **具体位置**：`articles/10/index.html: Part 1, paragraph 2 (line 54) & backend/content.json: "10".parts[0].paragraphs[1]`
- **原文摘录**：
  > One technician adjusted the hearing-room camera with a remote control, while a witness joined from an international media fellowship.
- **修改建议**：
  ```text
  One technician adjusted the hearing-room camera with a remote control, while a witness joined remotely during her international media fellowship.
  ```
- **问题分析**：fellowship 指研修项目或奖学金身份，并非物理地点或连线平台，joined from an international media fellowship 属于概念混淆的不地道搭配。
- **同步说明**：articles/10/index.html (line 54) 与 backend/content.json ("10".parts[0].paragraphs[1]) 需同步修改。

#### F003 **[B 级]** teeny 属于极度非正式的口语/儿语词汇，与法务听证叙述语体严重冲突；若强调引述当事人轻描淡写，应加引号标注。

- **具体位置**：`articles/10/index.html: Part 1, paragraph 2 (line 54) & backend/content.json: "10".parts[0].paragraphs[1]`
- **原文摘录**：
  > Lawyers advised him to plead carefully rather than minimize the damage as a teeny mistake.
- **修改建议**：
  ```text
  Lawyers advised him to plead carefully rather than dismiss the damage as a "teeny" mistake.
  ```
- **问题分析**：teeny 属于极度非正式的口语/儿语词汇，与法务听证叙述语体严重冲突；若强调引述当事人轻描淡写，应加引号标注。
- **同步说明**：articles/10/index.html (line 54) 与 backend/content.json ("10".parts[0].paragraphs[1]) 需同步修改。

#### F004 **[C 级]** 表示屋檐排水口喷出的水柱或龙吸水现象，英语标准规范拼写为单字 waterspout，分写为 water spout 属非标准拼写。

- **具体位置**：`articles/10/index.html: Part 1, paragraph 2 (line 54) & backend/content.json: "10".parts[0].paragraphs[1]`
- **原文摘录**：
  > Outside, rain poured from a broken roof channel like a water spout, delaying the next witness.
- **修改建议**：
  ```text
  Outside, rain poured from a broken roof channel like a waterspout, delaying the next witness.
  ```
- **问题分析**：表示屋檐排水口喷出的水柱或龙吸水现象，英语标准规范拼写为单字 waterspout，分写为 water spout 属非标准拼写。
- **同步说明**：articles/10/index.html (line 54) 与 backend/content.json ("10".parts[0].paragraphs[1]) 需同步修改。

#### F005 **[B 级]** “introduced the informal pattern bounce off”是典型的教学提纲元语言泄漏进故事叙述中，策展人不可能向青少年“介绍非正式句式”，AI腔极重。

- **具体位置**：`articles/10/index.html: Part 2, paragraph 2 (line 78) & backend/content.json: "10".parts[1].paragraphs[1]`
- **原文摘录**：
  > Curators invited ideas from local youth and introduced the informal pattern bounce off: students could bounce proposals off local mentors in open workshops.
- **修改建议**：
  ```text
  Curators invited ideas from local youth and encouraged them to bounce proposals off local mentors in open workshops.
  ```
- **问题分析**：“introduced the informal pattern bounce off”是典型的教学提纲元语言泄漏进故事叙述中，策展人不可能向青少年“介绍非正式句式”，AI腔极重。
- **同步说明**：articles/10/index.html (line 78) 与 backend/content.json ("10".parts[1].paragraphs[1]) 需同步修改。

#### F006 **[B 级]** “the Jewish people”在英语中是犹太民族的专有集合名词，不能用来指代特定街区开店的局部具体商户居民（中文纯译文也自行修正为了“犹太居民”）。

- **具体位置**：`articles/10/index.html: Part 2, paragraph 2 (line 78) & backend/content.json: "10".parts[1].paragraphs[1]`
- **原文摘录**：
  > A local history group contributed a respectful exhibit about the Jewish people who had once run shops in the district.
- **修改建议**：
  ```text
  A local history group contributed a respectful exhibit about the Jewish residents who had once run shops in the district.
  ```
- **问题分析**：“the Jewish people”在英语中是犹太民族的专有集合名词，不能用来指代特定街区开店的局部具体商户居民（中文纯译文也自行修正为了“犹太居民”）。
- **同步说明**：articles/10/index.html (line 78) 与 backend/content.json ("10".parts[1].paragraphs[1]) 需同步修改。

### 维度 2：中文译文（忠实度、编织关键词位置、通顺度）

*检查编织译文（中英夹杂）与纯中文译文对原文的忠实度、语序合理性及谓宾搭配自然度。*

#### F007 **[C 级]** 编织译文引号内保留了小写字母 i，应同步修正为规范的大写字母 I。

- **具体位置**：`articles/10/index.html: Part 1, weave paragraph 1 (line 48) & backend/content.json: "10".parts[0].weaveParagraphs[0]`
- **原文摘录**：
  > 当制片人被问及一段伪造引语时，他在消息中承认：“i made it up。”
- **修改建议**：
  ```text
  当制片人被问及一段伪造引语时，他在消息中承认：“I made it up。”
  ```
- **问题分析**：编织译文引号内保留了小写字母 i，应同步修正为规范的大写字母 I。
- **同步说明**：articles/10/index.html (line 48) 与 backend/content.json ("10".parts[0].weaveParagraphs[0]) 需同步修改。

#### F008 **[B 级]** 原文为“gave an informed account”（作了知情/详实的陈述），编织译文将 informed 错置修饰“资料”，扭曲了原文谓语宾语结构。

- **具体位置**：`articles/10/index.html: Part 1, weave paragraph 2 (line 49) & backend/content.json: "10".parts[0].weaveParagraphs[1]`
- **原文摘录**：
  > 她根据 informed 资料作证，并敦促委员会针对 upcoming 的发行协议作出 informed decisions。
- **修改建议**：
  ```text
  她作了 informed 陈述，并敦促委员会针对 upcoming 的发行协议作出 informed decisions。
  ```
- **问题分析**：原文为“gave an informed account”（作了知情/详实的陈述），编织译文将 informed 错置修饰“资料”，扭曲了原文谓语宾语结构。
- **同步说明**：articles/10/index.html (line 49) 与 backend/content.json ("10".parts[0].weaveParagraphs[1]) 需同步修改。

#### F009 **[B 级]** impudently 是副词（无礼地），直接挂在汉语名词“态度”后作表语构成“态度无礼地”，产生词性搭配语法冲突。

- **具体位置**：`articles/10/index.html: Part 1, weave paragraph 3 (line 50) & backend/content.json: "10".parts[0].weaveParagraphs[2]`
- **原文摘录**：
  > 制片人起初态度 impudently，但 eventually 承认了责任。
- **修改建议**：
  ```text
  制片人起初发言十分 impudently，但 eventually 承认了责任。
  ```
- **问题分析**：impudently 是副词（无礼地），直接挂在汉语名词“态度”后作表语构成“态度无礼地”，产生词性搭配语法冲突。
- **同步说明**：articles/10/index.html (line 50) 与 backend/content.json ("10".parts[0].weaveParagraphs[2]) 需同步修改。

#### F010 **[B 级]** 编织译文将宏观概念 the Jewish people 嵌入局部街区商户语境，表意失准，且与全译本中的“犹太居民”产生矛盾。

- **具体位置**：`articles/10/index.html: Part 2, weave paragraph 2 (line 73) & backend/content.json: "10".parts[1].weaveParagraphs[1]`
- **原文摘录**：
  > 介绍过去曾在这个街区经营商店的 the Jewish people。
- **修改建议**：
  ```text
  介绍过去曾在这个街区经营商店的 Jewish residents（犹太居民）。
  ```
- **问题分析**：编织译文将宏观概念 the Jewish people 嵌入局部街区商户语境，表意失准，且与全译本中的“犹太居民”产生矛盾。
- **同步说明**：articles/10/index.html (line 73) 与 backend/content.json ("10".parts[1].weaveParagraphs[1]) 需同步修改。

#### F011 **[C 级]** software action 译为“软件按钮”不够准确，且编织译文与原版纯译文对同一词语的译法不一致。

- **具体位置**：`articles/10/index.html: Part 2, weave paragraph 3 (line 74) vs translation paragraph 3 (line 81)`
- **原文摘录**：
  > 编织译文：没有把它解释成软件按钮。 / 纯译文：没有把它臆解为软件操作。
- **修改建议**：
  ```text
  统一为：没有把它臆解为软件操作。
  ```
- **问题分析**：software action 译为“软件按钮”不够准确，且编织译文与原版纯译文对同一词语的译法不一致。
- **同步说明**：articles/10/index.html (line 74) 与 backend/content.json ("10".parts[1].weaveParagraphs[2]) 需统一改为“软件操作”。

### 维度 3：词条释义（语境契合度、一词多义、词性与词形规范）

*评估词条收录的词头形态（原型 vs 屈折式）、大小写、语境义项精准度及词性规范。*

#### F012 **[A 级]** 词条词头中英语第一人称代词 i 未大写，违背英语基本拼写规则。

- **具体位置**：`articles/10/index.html: Part 1, Term 7 (line 48/52) & backend/content.json: "10".parts[0].terms[6]`
- **原文摘录**：
  > term: "i made it up", definition: "那是我编出来的"
- **修改建议**：
  ```text
  term: "I made it up", definition: "那是我编出来的"
  ```
- **问题分析**：词条词头中英语第一人称代词 i 未大写，违背英语基本拼写规则。
- **同步说明**：articles/10/index.html (data-term 属性) 与 backend/content.json (terms 数组) 需同步将 i 改为大写 I。

#### F013 **[B 级]** 词条收录了过去式 secured 而非词典原形 secure，与下方学习卡片中的搭配原形 secure original recordings 不一致。

- **具体位置**：`articles/10/index.html: Part 1, Term 22 (line 50/56) & backend/content.json: "10".parts[0].terms[21]`
- **原文摘录**：
  > term: "secured", definition: "取得并保护好"
- **修改建议**：
  ```text
  term: "secure", definition: "获得并妥善保全；确保"
  ```
- **问题分析**：词条收录了过去式 secured 而非词典原形 secure，与下方学习卡片中的搭配原形 secure original recordings 不一致。
- **同步说明**：articles/10/index.html (data-term 属性) 与 backend/content.json (terms 数组) 需同步还原为原形 secure。

#### F014 **[B 级]** 收录 get + 过去分词被动语态短语作为独立词条不符合词条编纂规范，应收录核心动词 address。

- **具体位置**：`articles/10/index.html: Part 2, Term 9 (line 72/76) & backend/content.json: "10".parts[1].terms[8]`
- **原文摘录**：
  > term: "get addressed", definition: "得到处理"
- **修改建议**：
  ```text
  term: "address", definition: "处理；应对"
  ```
- **问题分析**：收录 get + 过去分词被动语态短语作为独立词条不符合词条编纂规范，应收录核心动词 address。
- **同步说明**：articles/10/index.html (data-term 属性) 与 backend/content.json (terms 数组) 需同步还原为核心词 address。

#### F015 **[B 级]** 释义“犹太民族”是宏观专有名词，与正文指代在特定街区开店的个体商户存在语境脱节，需补充说明或联动正文调整。

- **具体位置**：`articles/10/index.html: Part 2, Term 19 (line 73/78) & backend/content.json: "10".parts[1].terms[18]`
- **原文摘录**：
  > term: "the Jewish people", definition: "犹太民族"
- **修改建议**：
  ```text
  term: "the Jewish people", definition: "犹太民族（正文中特指当地街区犹太居民/商户）"
  ```
- **问题分析**：释义“犹太民族”是宏观专有名词，与正文指代在特定街区开店的个体商户存在语境脱节，需补充说明或联动正文调整。
- **同步说明**：articles/10/index.html (data-definition 属性) 与 backend/content.json (terms 数组) 需同步修正释义。

#### F016 **[C 级]** 普通副词词条因在正文中位于句首而保留了大写 Indeed，词典式词头应还原为小写 indeed。

- **具体位置**：`articles/10/index.html: Part 2, Term 21 (line 74/80) & backend/content.json: "10".parts[1].terms[20]`
- **原文摘录**：
  > term: "Indeed", definition: "确实"
- **修改建议**：
  ```text
  term: "indeed", definition: "确实"
  ```
- **问题分析**：普通副词词条因在正文中位于句首而保留了大写 Indeed，词典式词头应还原为小写 indeed。
- **同步说明**：articles/10/index.html (data-term 属性) 与 backend/content.json (terms 数组) 需同步改为小写 indeed。

#### F017 **[C 级]** 词条直接采用正文登记表上的大写分写 Out License 入词，建议主词头规范为标准通用连字形式 out-license。

- **具体位置**：`articles/10/index.html: Part 2, Term 25 (line 74/80) & backend/content.json: "10".parts[1].terms[24]`
- **原文摘录**：
  > term: "Out License", definition: "对外许可；标准写法通常为 out-license"
- **修改建议**：
  ```text
  term: "out-license", definition: "对外许可协议（权利人授权第三方商业化）"
  ```
- **问题分析**：词条直接采用正文登记表上的大写分写 Out License 入词，建议主词头规范为标准通用连字形式 out-license。
- **同步说明**：articles/10/index.html (data-term 属性) 与 backend/content.json (terms 数组) 建议统一使用规范连字符写法。

### 维度 4：音标（美式音标、重音、音节切分、词典对齐）

*全面核查美式音标（IPA）准确性、主次重音位置、音节切分边界及缺失音标的补齐。*

#### F018 **[A 级]** 元音严重错误：/ɜːr/ 是 nurse/burn 的长元音，将 urine 拼成了类似“yearn”的错误读音，美音标准发音应为 /ˈjʊrɪn/ 或 /ˈjʊrən/。

- **具体位置**：`articles/10/index.html: Part 2, Term 7 (line 72/76)`
- **原文摘录**：
  > data-pronunciation="ˈjɜːrən", data-tooltip="美音 /ˈjɜːrən/　尿液"
- **修改建议**：
  ```text
  data-pronunciation="ˈjʊrɪn", data-tooltip="美音 /ˈjʊrɪn/　尿液"
  ```
- **问题分析**：元音严重错误：/ɜːr/ 是 nurse/burn 的长元音，将 urine 拼成了类似“yearn”的错误读音，美音标准发音应为 /ˈjʊrɪn/ 或 /ˈjʊrən/。
- **同步说明**：articles/10/index.html 中两处 span 的 data-pronunciation、data-tooltip、aria-label 需修正。

#### F019 **[A 级]** 主重音符号 ˈ 错置在辅音 n 之后，且双音节前缀附加了多余的次重音 ˌ，标准美音为 /ɪnˈfɔrmd/。

- **具体位置**：`articles/10/index.html: Part 1, Term 11 (line 49/54)`
- **原文摘录**：
  > data-pronunciation="ˌɪˈnfɔrmd", data-tooltip="美音 /ˌɪˈnfɔrmd/　有充分了解的"
- **修改建议**：
  ```text
  data-pronunciation="ɪnˈfɔrmd", data-tooltip="美音 /ɪnˈfɔrmd/　有充分了解的"
  ```
- **问题分析**：主重音符号 ˈ 错置在辅音 n 之后，且双音节前缀附加了多余的次重音 ˌ，标准美音为 /ɪnˈfɔrmd/。
- **同步说明**：articles/10/index.html 中两处 span 需修正。

#### F020 **[A 级]** 逐词读音中 informed 继承了上述切分错位与冗余次重音错误，应修正为 ɪnˈfɔrmd。

- **具体位置**：`articles/10/index.html: Part 1, Term 12 (line 49/54)`
- **原文摘录**：
  > data-pronunciation="ˌɪˈnfɔrmd dɪˈsɪʒənz", data-tooltip="美式逐词读音 /ˌɪˈnfɔrmd dɪˈsɪʒənz/　知情决策"
- **修改建议**：
  ```text
  data-pronunciation="ɪnˈfɔrmd dɪˈsɪʒənz", data-tooltip="美式逐词读音 /ɪnˈfɔrmd dɪˈsɪʒənz/　知情决策"
  ```
- **问题分析**：逐词读音中 informed 继承了上述切分错位与冗余次重音错误，应修正为 ɪnˈfɔrmd。
- **同步说明**：articles/10/index.html 中两处 span 需修正。

#### F021 **[A 级]** 重音符号 ˈ 错置在辅音 n 之后，音节切分错误且多出次重音，标准美音应为 /ɪnˈdʒʌŋkʃən/。

- **具体位置**：`articles/10/index.html: Part 1, Term 26 (line 50/56)`
- **原文摘录**：
  > data-pronunciation="ˌɪˈndʒʌŋkʃən", data-tooltip="美音 /ˌɪˈndʒʌŋkʃən/　法院发布的禁令"
- **修改建议**：
  ```text
  data-pronunciation="ɪnˈdʒʌŋkʃən", data-tooltip="美音 /ɪnˈdʒʌŋkʃən/　法院发布的禁令"
  ```
- **问题分析**：重音符号 ˈ 错置在辅音 n 之后，音节切分错误且多出次重音，标准美音应为 /ɪnˈdʒʌŋkʃən/。
- **同步说明**：articles/10/index.html 中两处 span 需修正。

#### F022 **[A 级]** 重音符号错置在辅音 n 之后且附加多余次重音，标准美音应为 /ɪnˈdid/。

- **具体位置**：`articles/10/index.html: Part 2, Term 21 (line 74/80)`
- **原文摘录**：
  > data-pronunciation="ˌɪˈndid", data-tooltip="美音 /ˌɪˈndid/　确实"
- **修改建议**：
  ```text
  data-pronunciation="ɪnˈdid", data-tooltip="美音 /ɪnˈdid/　确实"
  ```
- **问题分析**：重音符号错置在辅音 n 之后且附加多余次重音，标准美音应为 /ɪnˈdid/。
- **同步说明**：articles/10/index.html 中两处 span 需修正。

#### F023 **[A 级]** 重音符号错置导致形成英语非法的音节头 ng，且首音节元音美音应为 /ʌ/，正确为 /ʌnˈgɑdli/ 或 /ʌnˈgɔdli/。

- **具体位置**：`articles/10/index.html: Part 2, Term 6 (line 72/76)`
- **原文摘录**：
  > data-pronunciation="əˈngɔdli", data-tooltip="美音 /əˈngɔdli/　极不合理的；骇人的"
- **修改建议**：
  ```text
  data-pronunciation="ʌnˈgɑdli", data-tooltip="美音 /ʌnˈgɑdli/　极不合理的；骇人的"
  ```
- **问题分析**：重音符号错置导致形成英语非法的音节头 ng，且首音节元音美音应为 /ʌ/，正确为 /ʌnˈgɑdli/ 或 /ʌnˈgɔdli/。
- **同步说明**：articles/10/index.html 中两处 span 需修正。

#### F024 **[A 级]** control 的重音符号 ˈ 错置在辅音 n 之前（kəˈntroʊl），切断了音节尾，正确应为 kənˈtroʊl。

- **具体位置**：`articles/10/index.html: Part 1, Term 9 (line 49/54)`
- **原文摘录**：
  > data-pronunciation="rɪˈmoʊt kəˈntroʊl", data-tooltip="美式逐词读音 /rɪˈmoʊt kəˈntroʊl/　遥控器"
- **修改建议**：
  ```text
  data-pronunciation="rɪˈmoʊt kənˈtroʊl", data-tooltip="美式逐词读音 /rɪˈmoʊt kənˈtroʊl/　遥控器"
  ```
- **问题分析**：control 的重音符号 ˈ 错置在辅音 n 之前（kəˈntroʊl），切断了音节尾，正确应为 kənˈtroʊl。
- **同步说明**：articles/10/index.html 中两处 span 需修正。

#### F025 **[A 级]** 次重音符号 ˌ 错置在辅音 k 之前（ˈbæˌk...），拆散了复合词第一部分 back 的语素边界，应为 /ˈbækˌslæʃ/。

- **具体位置**：`articles/10/index.html: Part 1, Term 6 (line 48/52)`
- **原文摘录**：
  > data-pronunciation="ˈbæˌkslæʃ", data-tooltip="美音 /ˈbæˌkslæʃ/　反斜杠"
- **修改建议**：
  ```text
  data-pronunciation="ˈbækˌslæʃ", data-tooltip="美音 /ˈbækˌslæʃ/　反斜杠"
  ```
- **问题分析**：次重音符号 ˌ 错置在辅音 k 之前（ˈbæˌk...），拆散了复合词第一部分 back 的语素边界，应为 /ˈbækˌslæʃ/。
- **同步说明**：articles/10/index.html 中两处 span 需修正。

#### F026 **[A 级]** 次重音符号 ˌ 错置在辅音 p 之前，破坏了前缀语素 up 的音节完整性，正确应为 /ˈʌpˌkʌmɪŋ/。

- **具体位置**：`articles/10/index.html: Part 1, Term 13 (line 49/54)`
- **原文摘录**：
  > data-pronunciation="ˈʌˌpkʌmɪŋ", data-tooltip="美音 /ˈʌˌpkʌmɪŋ/　即将到来的"
- **修改建议**：
  ```text
  data-pronunciation="ˈʌpˌkʌmɪŋ", data-tooltip="美音 /ˈʌpˌkʌmɪŋ/　即将到来的"
  ```
- **问题分析**：次重音符号 ˌ 错置在辅音 p 之前，破坏了前缀语素 up 的音节完整性，正确应为 /ˈʌpˌkʌmɪŋ/。
- **同步说明**：articles/10/index.html 中两处 span 需修正。

#### F027 **[A 级]** 次重音符号 ˌ 错置在 g 之前，造成英语非法的音节头 gn，正确音标应为 /ˈdezɪgˌneɪt/。

- **具体位置**：`articles/10/index.html: Part 2, Term 11 (line 73/78)`
- **原文摘录**：
  > data-pronunciation="ˈdezəˌgneɪt", data-tooltip="美音 /ˈdezəˌgneɪt/　指定"
- **修改建议**：
  ```text
  data-pronunciation="ˈdezɪgˌneɪt", data-tooltip="美音 /ˈdezɪgˌneɪt/　指定"
  ```
- **问题分析**：次重音符号 ˌ 错置在 g 之前，造成英语非法的音节头 gn，正确音标应为 /ˈdezɪgˌneɪt/。
- **同步说明**：articles/10/index.html 中两处 span 需修正。

#### F028 **[A 级]** 正文核心生词完全缺失美式音标和发音类型标签。

- **具体位置**：`articles/10/index.html: Part 1, Term 25 (line 50/56)`
- **原文摘录**：
  > 缺少 data-pronunciation 和 data-pronunciation-label，data-tooltip="无礼地"
- **修改建议**：
  ```text
  data-pronunciation="ˈɪmpjədəntli", data-pronunciation-label="美音", data-tooltip="美音 /ˈɪmpjədəntli/　无礼地"
  ```
- **问题分析**：正文核心生词完全缺失美式音标和发音类型标签。
- **同步说明**：articles/10/index.html 中两处 span 需补充属性。

#### F029 **[A 级]** 标准几何生词完全缺失美式音标和发音类型标签。

- **具体位置**：`articles/10/index.html: Part 2, Term 16 (line 73/78)`
- **原文摘录**：
  > 缺少 data-pronunciation 和 data-pronunciation-label，data-tooltip="菱形"
- **修改建议**：
  ```text
  data-pronunciation="ˈrɑmbəs", data-pronunciation-label="美音", data-tooltip="美音 /ˈrɑmbəs/　菱形"
  ```
- **问题分析**：标准几何生词完全缺失美式音标和发音类型标签。
- **同步说明**：articles/10/index.html 中两处 span 需补充属性。

#### F030 **[B 级]** 首字母缩写词条缺少字母读音音标与标签。

- **具体位置**：`articles/10/index.html: Part 2, Term 3 (line 72/76)`
- **原文摘录**：
  > 缺少 data-pronunciation 和 data-pronunciation-label，data-tooltip="英属维尔京群岛"
- **修改建议**：
  ```text
  data-pronunciation="ˌbi ˌvi ˈaɪ", data-pronunciation-label="美式字母读音", data-tooltip="美式字母读音 /ˌbi ˌvi ˈaɪ/　英属维尔京群岛"
  ```
- **问题分析**：首字母缩写词条缺少字母读音音标与标签。
- **同步说明**：articles/10/index.html 中两处 span 需补充属性。

#### F031 **[B 级]** 复合名词词条完全缺失音标与发音标签。

- **具体位置**：`articles/10/index.html: Part 2, Term 25 (line 74/80)`
- **原文摘录**：
  > 缺少 data-pronunciation 和 data-pronunciation-label，data-tooltip="对外许可；标准写法通常为 out-license"
- **修改建议**：
  ```text
  data-pronunciation="ˈaʊt ˌlaɪsəns", data-pronunciation-label="美式逐词读音", data-tooltip="美式逐词读音 /ˈaʊt ˌlaɪsəns/　对外许可；标准写法通常为 out-license"
  ```
- **问题分析**：复合名词词条完全缺失音标与发音标签。
- **同步说明**：articles/10/index.html 中两处 span 需补充属性。

#### F032 **[B 级]** 美式主流权威词典（韦氏、牛津美音）该词主重音在第二音节 /frʌˈstreɪtɪŋ/，首音节主重音属非推荐变体。

- **具体位置**：`articles/10/index.html: Part 2, Term 5 (line 72/76)`
- **原文摘录**：
  > data-pronunciation="ˈfrʌˌstreɪtɪŋ", data-tooltip="美音 /ˈfrʌˌstreɪtɪŋ/　令人沮丧的"
- **修改建议**：
  ```text
  data-pronunciation="frʌˈstreɪtɪŋ", data-tooltip="美音 /frʌˈstreɪtɪŋ/　令人沮丧的"
  ```
- **问题分析**：美式主流权威词典（韦氏、牛津美音）该词主重音在第二音节 /frʌˈstreɪtɪŋ/，首音节主重音属非推荐变体。
- **同步说明**：articles/10/index.html 中两处 span 建议修正。

### 维度 5：学习卡片（搭配真实性、辨析准确性、例证与排版）

*核对“搭配与用法”学习卡片的搭配地道性、指导语准确度及 HTML 排版字符规范。*

#### F033 **[C 级]** 学习卡片中的 Markdown 反引号未渲染，在 HTML 页面中裸露展示为字符 `make up`，影响前端视觉排版。

- **具体位置**：`articles/10/index.html: Part 1, usage-band (line 63) & backend/content.json: "10".parts[0].studyBlocks[2]`
- **原文摘录**：
  > <li data-study-block="2" class="guidance">`make up` 可表示编造，也可表示和解；必须依靠上下文判断。</li>
- **修改建议**：
  ```text
  <li data-study-block="2" class="guidance"><code>make up</code> 可表示编造，也可表示和解；必须依靠上下文判断。</li>
  ```
- **问题分析**：学习卡片中的 Markdown 反引号未渲染，在 HTML 页面中裸露展示为字符 `make up`，影响前端视觉排版。
- **同步说明**：articles/10/index.html (line 63) 转为 <code>，backend/content.json 决定是否保留 markdown 语法。

#### F034 **[C 级]** Part 2 学习卡片多处指导语中包含未解析的 Markdown 反引号字符。

- **具体位置**：`articles/10/index.html: Part 2, usage-band (lines 89, 91, 93) & backend/content.json: "10".parts[1].studyBlocks[4, 6, 8]`
- **原文摘录**：
  > 裸露反引号：`designate A as B`、`an idea`、`cum`
- **修改建议**：
  ```text
  将三处 guidance 中的原生反引号在 HTML 中替换为 <code> 标签。
  ```
- **问题分析**：Part 2 学习卡片多处指导语中包含未解析的 Markdown 反引号字符。
- **同步说明**：articles/10/index.html (lines 89, 91, 93) 需修正为规范 HTML 标签。

### 维度 6：例句页（地道度、分组代表性、篇章匹配度）

*排查例句库（sentences/index.html）中归属于第 10 篇（data-act="10"）的例句语法与选词价值。*

#### F035 **[A 级]** 两人争执后和解，英语不及物动词短语应为 make up；make it up 必须加宾语对象（如 make it up to sb 弥补某人，或 make it up with sb 与某人和好），单用 make it up 属于语法与动词短语搭配错误。

- **具体位置**：`sentences/index.html: #sentence-60 (lines 563-571)`
- **原文摘录**：
  > <p class="sentence-english" lang="en">They had a big argument, but they managed to make it up.</p>
<p class="sentence-chinese" lang="zh-CN">他们大吵了一架，但最终还是和解了。</p>
- **修改建议**：
  ```text
  <p class="sentence-english" lang="en">They had a big argument, but they managed to make up.</p> (且词头规范为 make up)
  ```
- **问题分析**：两人争执后和解，英语不及物动词短语应为 make up；make it up 必须加宾语对象（如 make it up to sb 弥补某人，或 make it up with sb 与某人和好），单用 make it up 属于语法与动词短语搭配错误。
- **同步说明**：仅在 sentences/index.html 修改。

#### F036 **[B 级]** 第 10 篇为高难度法律伦理篇章，选入小学基础词汇 remote control（电视遥控器）作为全篇仅有的 3 条例句之一，严重脱离文章难度与教学价值。

- **具体位置**：`sentences/index.html: #sentence-61 (lines 572-580)`
- **原文摘录**：
  > <h2 lang="en">remote control</h2>
<p class="sentence-english" lang="en">I lost the remote control for the TV.</p>
<p class="sentence-chinese" lang="zh-CN">我把电视遥控器弄丢了。</p>
- **修改建议**：
  ```text
  替换为契合第 10 篇法律与公共生活主题的核心高价值词组，如：
<h2 lang="en">issue an injunction</h2>
<p class="sentence-english" lang="en">The court issued an injunction to stop the unauthorized distribution of the film.</p>
<p class="sentence-chinese" lang="zh-CN">法院发布禁令，叫停该影片的未授权发行。</p>
  ```
- **问题分析**：第 10 篇为高难度法律伦理篇章，选入小学基础词汇 remote control（电视遥控器）作为全篇仅有的 3 条例句之一，严重脱离文章难度与教学价值。
- **同步说明**：仅在 sentences/index.html 修改。

#### F037 **[B 级]** 例句库覆盖率严重偏低，且完全遗漏了第 10 篇核心法务和公众生活专业表达。

- **具体位置**：`sentences/index.html: data-act="10" (lines 563-589)`
- **原文摘录**：
  > 第 10 篇全篇 51 个词条，例句页仅收录 3 条（60 make it up, 61 remote control, 62 all together）
- **修改建议**：
  ```text
  扩充第 10 篇重点搭配例句，覆盖 enter formal liquidation、make informed decisions、bounce an idea off someone 等高价值词汇。
  ```
- **问题分析**：例句库覆盖率严重偏低，且完全遗漏了第 10 篇核心法务和公众生活专业表达。
- **同步说明**：在 sentences/index.html 扩充条目。

### 维度 7：事实与文化（实体真实性、文化背景、政治与族群指称）

*核验真实地名（BVI）、虚构剧名标记、敏感辱骂词汇语境及族群文化指称（the Jewish people）的得体性。*

#### F038 **[B 级]** 文化历史指称失范：the Jewish people 是具有庄严历史与法律属性的犹太民族全称，用来直接限定修饰特定街区开小店的商户，文化概念尺度使用不当。

- **具体位置**：`articles/10/index.html: Part 2, paragraph 2 (line 78) & backend/content.json: "10".parts[1].paragraphs[1]`
- **原文摘录**：
  > A local history group contributed a respectful exhibit about the Jewish people who had once run shops in the district.
- **修改建议**：
  ```text
  A local history group contributed a respectful exhibit about the Jewish residents who had once run shops in the district.
  ```
- **问题分析**：文化历史指称失范：the Jewish people 是具有庄严历史与法律属性的犹太民族全称，用来直接限定修饰特定街区开小店的商户，文化概念尺度使用不当。
- **同步说明**：articles/10/index.html (line 78) 与 backend/content.json ("10".parts[1].paragraphs[1]) 建议同步修改。

### 维度 8：一致性（全篇体例、大小写、译名统一、标记格式）

*检查同一词条在不同模块、不同阅读模式、不同译文之间的用词、大小写与格式一致性。*

#### F039 **[C 级]** 词条词头的大小写规范混乱，有的保留句首大写，有的违反语法小写代词，收录体例不统一。

- **具体位置**：`articles/10/index.html & backend/content.json: Term headwords casing across Part 1 & 2`
- **原文摘录**：
  > Part 1 Term 7: "i made it up"（小写 i） vs Part 2 Term 21: "Indeed"（大写 I） vs Part 2 Term 25: "Out License"（双词大写）
- **修改建议**：
  ```text
  建立统一的词头规范：普通单字小写（indeed），代词 I 大写（I made it up），复合词按标准字典词头（out-license）。
  ```
- **问题分析**：词条词头的大小写规范混乱，有的保留句首大写，有的违反语法小写代词，收录体例不统一。
- **同步说明**：articles/10/index.html (data-term) 与 backend/content.json (terms) 同步规范。

#### F040 **[B 级]** 词条屈折形式与原型形态收录标准不统一，且与学习卡片中的原型搭配产生形态割裂。

- **具体位置**：`articles/10/index.html & backend/content.json: Term lemmatization across Part 1 & 2`
- **原文摘录**：
  > Part 1 Term 22: "secured"（过去分词） vs Part 2 Term 9: "get addressed"（被动短语） vs 其余动词原形（secure, plead, designate）
- **修改建议**：
  ```text
  动词词条统一还原为原型形态：secure 与 address。
  ```
- **问题分析**：词条屈折形式与原型形态收录标准不统一，且与学习卡片中的原型搭配产生形态割裂。
- **同步说明**：articles/10/index.html 与 backend/content.json 同步还原原型。

#### F041 **[B 级]** 页面内编织译文（依附词条“犹太民族”）与纯译文（自行纠正为“犹太居民”）出现同一页面前后译法不一致。

- **具体位置**：`articles/10/index.html: Part 2, weave paragraph 2 (line 73) vs translation paragraph 2 (line 79)`
- **原文摘录**：
  > 编织译文：介绍过去曾在这个街区经营商店的 the Jewish people（词条对应“犹太民族”） / 纯译文：介绍过去曾在这个街区经营商店的犹太居民。
- **修改建议**：
  ```text
  两份译文与词条统一对齐为“犹太居民 / Jewish residents”。
  ```
- **问题分析**：页面内编织译文（依附词条“犹太民族”）与纯译文（自行纠正为“犹太居民”）出现同一页面前后译法不一致。
- **同步说明**：articles/10/index.html 与 backend/content.json 同步统一。

#### F042 **[C 级]** 同一原文 software action 在页面同一章节的不同阅读模式下译名不统一。

- **具体位置**：`articles/10/index.html: Part 2, weave paragraph 3 (line 74) vs translation paragraph 3 (line 81)`
- **原文摘录**：
  > 编织译文：没有把它解释成软件按钮。 / 纯译文：没有把它臆解为软件操作。
- **修改建议**：
  ```text
  统一为：没有把它臆解为软件操作。
  ```
- **问题分析**：同一原文 software action 在页面同一章节的不同阅读模式下译名不统一。
- **同步说明**：articles/10/index.html (line 74) 与 backend/content.json 编织段落同步统一。

#### F043 **[C 级]** 全中文段落翻译中个别词语保留了 Markdown 原生反引号，格式不规范且与其它段落排版体例不统一。

- **具体位置**：`articles/10/index.html: Translation paragraphs (line 53, line 81)`
- **原文摘录**：
  > Trans P1: 预告片把侮辱女性的词 `whore` 当成随意的娱乐 / Trans P7: 标签写着 `Out License`
- **修改建议**：
  ```text
  将全译文中的反引号去除或改为统一的中文引号/书名号。
  ```
- **问题分析**：全中文段落翻译中个别词语保留了 Markdown 原生反引号，格式不规范且与其它段落排版体例不统一。
- **同步说明**：仅在 articles/10/index.html 的 p.translation 标签中修正。

### 维度 9：两份内容同步（HTML 页面与 content.json 结构与数据对齐）

*对比 articles/10/index.html 与 backend/content.json 两套数据源的字段完整性、内容同步与顺序差异。*

#### F044 **[A 级]** 后台结构化数据源严重缺失前端展示所需的音标和音频字段，导致两份核心数据源结构性脱节，后台 AI 助手或 API 无法获取发音数据。

- **具体位置**：`backend/content.json vs articles/10/index.html: 全篇 51 个词条的音标与发音标签数据`
- **原文摘录**：
  > articles/10/index.html 具备完整的 data-pronunciation、data-pronunciation-label、data-audio、data-tooltip，而 backend/content.json 的 terms 数组仅有 term 和 definition，完全没有音标与音频字段。
- **修改建议**：
  ```text
  在 backend/content.json 的 terms 对象中补充 pronunciation、pronunciationLabel、audio 字段，实现前后端数据结构对齐。
  ```
- **问题分析**：后台结构化数据源严重缺失前端展示所需的音标和音频字段，导致两份核心数据源结构性脱节，后台 AI 助手或 API 无法获取发音数据。
- **同步说明**：backend/content.json 需架构级扩充字段，保持与前端 HTML 数据同步。

#### F045 **[B 级]** 后台数据源缺失完整的中文段落翻译，该内容目前仅在前端 HTML 中硬编码维护，无法被后台 API 或导出功能调用。

- **具体位置**：`backend/content.json vs articles/10/index.html: 8 个段落的纯中文全文翻译`
- **原文摘录**：
  > articles/10/index.html 维护了完整的 8 段中文纯译文（<p class="translation">），而 backend/content.json 的 parts 下仅有 paragraphs 和 weaveParagraphs，完全缺失 translations 字段。
- **修改建议**：
  ```text
  在 backend/content.json 的 parts 对象中增加 translations 数组字段，同步收录前端维护的 8 段中文译文。
  ```
- **问题分析**：后台数据源缺失完整的中文段落翻译，该内容目前仅在前端 HTML 中硬编码维护，无法被后台 API 或导出功能调用。
- **同步说明**：backend/content.json parts 需补充 translations 字段。

#### F046 **[C 级]** 编织译文由于汉语句式结构调整导致词汇出现先后顺序与后台按英文段落排列的 terms 数组不一致。

- **具体位置**：`backend/content.json vs articles/10/index.html: terms 数组顺序与编织译文展示顺序`
- **原文摘录**：
  > Part 1: content.json 为 informed -> informed decisions -> upcoming，编织译文实际出现顺序为 informed -> upcoming -> informed decisions；Part 2: content.json 为 clean up -> get addressed -> recursive，编织译文实际出现顺序为 clean up -> recursive -> get addressed。
- **修改建议**：
  ```text
  在数据层记录词条在编织语序中的位置索引，或保持 terms 与英文主线一致的同时对编织语序做出说明。
  ```
- **问题分析**：编织译文由于汉语句式结构调整导致词汇出现先后顺序与后台按英文段落排列的 terms 数组不一致。
- **同步说明**：无需强制调整数组顺序，但需在数据消费端注意语序与索引映射。

## 三、待裁决存疑条目 (Uncertain Issues)

以下条目涉及产品设计意图、叙事策略或跨系统架构权衡，建议由懂事长复核裁定：

### U001 [B 级 - 维度 1] clean up 词条释义仅给出了“大赚一笔”，但后半句却用 but 转折实体办公室保洁消杀（clear and disinfect），造成逻辑脱节与母语者语感上的断裂。

- **具体位置**：`articles/10/index.html: Part 2, paragraph 1 (line 76) & backend/content.json: "10".parts[1].paragraphs[0]`
- **原文摘录**：
  > A streaming company claimed it could clean up by turning the scandal into entertainment, but a professional crew was hired to clear and disinfect the office safely.
- **待复核问题**：**需要复核者判断：作者最初设计 clean up 时，是意在考察其俚语“大赚一笔”（与后半句构成反差但逻辑衔接生硬），还是考察双关/物理打扫？建议由懂事长决定是重写英文句子理顺逻辑，还是扩充词条释义为双关解读。**
- **建议应对方案**：
  ```text
  方案A（若意在赚钱）：While a streaming company claimed it could clean up financially by capitalizing on the scandal, the priority on-site was simply to clear and disinfect the office safely. / 方案B（若意在双关）：修整转折逻辑，并在卡片中明确指出兼具大赚一笔与打扫双关。
  ```
- **协同影响**：需协调英文原句、中文译文以及词条释义三处。

### U002 [B 级 - 维度 1] 正文中直接突兀地插入了词典式定义（In licensing, an out-license is an agreement...），并在结尾声明“rather than inventing a software action / 没有把它解释成软件按钮”，带有极其明显的防大模型混淆提示词残留痕迹，AI说教腔严重。

- **具体位置**：`articles/10/index.html: Part 2, paragraph 3 (line 80) & backend/content.json: "10".parts[1].paragraphs[2]`
- **原文摘录**：
  > The archive also preserved a line from an old licensing register labeled Out License. In licensing, an out-license is an agreement in which a rights holder grants a third party permission to use or commercialize intellectual property. The register did not state which rights or territory were covered, so the archive linked the label to the contract rather than inventing a software action.
- **待复核问题**：**需要复核者判断：本篇作为面向学习者的阅读材料，这种在叙事中直接插入辨析性科普（“不是软件按钮，是对外许可”）是否属于产品特意保留的“防坑提示”设计？如果是产品刻意设计的特色，可降级为保留；如果追求地道自然的故事叙事，则应重写去除提示词残留。**
- **建议应对方案**：
  ```text
  简化为自然的叙事：The archive also displayed an old register entry labeled "Out License"—a contract granting third-party rights to use intellectual property. Because the entry lacked specifics, curators linked the label directly to the physical agreement.
  ```
- **协同影响**：需同步修改英文正文、编织译文及纯译文。

### U003 [B 级 - 维度 6] 例句页中第 10 幕的 3 示例句严重偏向低阶日常口语，与第 10 篇法律危机的专业性定位严重脱节。

- **具体位置**：`sentences/index.html: data-act="10" (lines 563-589)`
- **原文摘录**：
  > 第 10 篇在例句页仅对应 3 条句子（#sentence-60 make it up, #sentence-61 remote control, #sentence-62 all together）。
- **待复核问题**：**需要复核者判断：例句库（sentences/index.html）的产品定位究竟是“全站各篇核心高价值生词的同步巩固库”，还是仅仅收录早期挑选的部分日常短语？如果是前者，当前第 10 幕的例句需要整体推倒重构；如果是后者，是否暂时维持现状？**
- **建议应对方案**：
  ```text
  根据全站产品定位决定是否将第 10 篇的核心搭配（如 enter formal liquidation, make informed decisions, bounce proposals off someone 等）全面入库。
  ```
- **协同影响**：仅涉及 sentences/index.html 的例句架构与选词策略。

## 四、按维度 × 严重程度统计表

| 维度编号与名称 | A (必须修改) | B (建议修改) | C (顺手优化) | 维度合计 |
| :--- | :---: | :---: | :---: | :---: |
| 1. 英文本身 | 1 | 4 | 1 | **6** |
| 2. 中文译文 | 0 | 3 | 2 | **5** |
| 3. 词条释义 | 1 | 3 | 2 | **6** |
| 4. 音标 | 12 | 3 | 0 | **15** |
| 5. 学习卡片 | 0 | 0 | 2 | **2** |
| 6. 例句页 | 1 | 2 | 0 | **3** |
| 7. 事实与文化 | 0 | 1 | 0 | **1** |
| 8. 一致性 | 0 | 2 | 3 | **5** |
| 9. 两份内容同步 | 1 | 1 | 1 | **3** |
| **全站总计** | **16** | **19** | **11** | **46** |

## 五、核心系统性问题深度分析与治理建议

### 1. 音标生成的系统性音节切分缺陷（最严重、受损面积最大）
- **现象**：在全篇 51 个词条中，共有 10 个词条因相同的底层音节切分算法错误导致音标错乱。具体规律为：
  - **前缀鼻音 coda 错切**：在 `in-`、`un-`、`con-` 等音节后，主重音 `ˈ` 总是错误地插入在辅音 `/n/` 之前，并将次重音 `ˌ` 错误地加在前缀首字母前（如 `ˌɪˈnfɔrmd`、`ˌɪˈndʒʌŋkʃən`、`ˌɪˈndid`、`kəˈntroʊl`、`əˈngɔdli`）。这使得单词在音标层面变成了非法的音节划分（甚至在 `ungodly` 中拆出了英语中不存在的音节首音 `ng`）。
  - **复合词语素边界错切**：在 `backslash`（`ˈbæˌkslæʃ`）和 `upcoming`（`ˈʌˌpkʌmɪŋ`）中，次重音符号 `ˌ` 分别被插在了第一语素结尾辅音 `/k/`、`/p/` 之前，切碎了原词根；在 `designate`（`ˈdezəˌgneɪt`）中，次重音插在 `/g/` 前，形成了非法的 `gn-` 音节头。
  - **恶公元音错误**：`urine` 竟然标成了 `/ˈjɜːrən/`（/ɜːr/ 对应 nurse/burn，读成 yearn），完全背离美音 `/ˈjʊrɪn/`。
  - **核心词音标整词缺失**：`impudently`、`rhombus`、`BVI`、`Out License` 4 个词条完全缺少 `data-pronunciation` 与相关发音标签。
- **治理建议**：立即停止对单篇文章手工修补音标，应对全站 23 篇文章的音标字典做一次自动化跑批校验脚本，利用权威美音词典库（如 CMUdict、Webster 或 Cambridge）对全站音标执行自动化全量重新对齐和重写。

### 2. 双数据源（HTML vs content.json）结构性脱节
- **现象**：`articles/10/index.html` 与 `backend/content.json` 虽然文字大部分相同，但在数据结构上存在严重裂痕：
  - `content.json` 完全没有收录音标数据（`pronunciation`）、发音分类（`pronunciationLabel`）和音频映射（`audio`）；
  - `content.json` 完全缺失每篇文章完整的中文段落翻译（`<p class="translation">`）；
  - 词条序列在 Weave 模式下与 backend 数组因汉语语序调整而倒置（如 Part 1 的 `upcoming` 与 `informed decisions`）。
- **治理建议**：确立“单一事实来源（Single Source of Truth）”。由后台结构化数据充当真源，将音标、音频引用、段落纯译文纳入 `content.json` 的标准 JSON Schema，前端页面（HTML）改由模板脚本自动化编译生成，杜绝手动修改 HTML 造成的版本漂移。

### 3. AI 提示词与词汇大纲“元语言泄漏”
- **现象**：正文中多次出现显式教材痕迹与 AI 指令泄漏：
  - `Curators ... introduced the informal pattern bounce off: students could bounce proposals...`（直接把大纲句型提示语写进了展览故事）；
  - `In licensing, an out-license is an agreement ... rather than inventing a software action.`（正文突兀插入词典定义，且附带防大模型混淆的免责声明）；
  - 小写 `i made it up`（提示词词表中为小写，生成模型未做首字母校正直接内嵌）。
- **治理建议**：在故事润色阶段加入去教材化、去元语言提示规则（System Prompt），清除所有“pattern: xxx”、“rather than confusing with xxx”式的AI刻意辨析句式，使故事叙事自然通顺。

### 4. 词条收录规范化与例句库脱节
- **现象**：词条词头存在屈折形式收录（`secured`、`get addressed`）与大小写不规范（`Indeed`、`i made it up`），而例句库（`sentences/index.html`）仅挑出 3 句，且包含了极其琐碎的 `remote control`（丢了电视遥控器），对第 10 篇核心高阶法律概念零覆盖。
- **治理建议**：规范词汇库的 Lemmatization（词元还原）策略，强制词条以原形入库；例句库应与各篇的核心卡片搭配（如 `issue an injunction`、`enter formal liquidation`）深度联动，提升学习系统整体的教学一致性与专业度。
