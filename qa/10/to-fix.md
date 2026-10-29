# 第 10 篇待修改清单（已应用 Orion 覆盖规则）

共 44 条（其中 ['F044', 'F045'] 仅记录不改文件）。

规则覆盖：已删 O001（与 F001 重复）、O003（whore 长音）、O006（无需改）；proposed IPA 已去掉 ː（保留 ɜːr）。

## F001 | 改法调整 | 维度1 | A
- 位置：articles/10/index.html: Part 1, paragraph 0 (line 52) & backend/content.json: "10".parts[0].paragraphs[0]
- 原文：he admitted in a message, i made it up.
- 改法：he admitted in a message, "I made it up."
- 理由：问题成立：I 必须大写、引述原话需加引号。但需注意此处 "i made it up" 同时是词条词头，故正文刻意小写可能是为了与词条一致；无论如何 I 大写是硬性语法规则，须改。Flash 的改法正确。唯一补充：HTML 中该短语被 <span> 标签包裹为词条，改动需确保不破坏 data-term 引用。
- 同步：articles/10/index.html 两处（weave line 48 + english line 52）及 backend/content.json parts[0].paragraphs[0] 同步修改。

## F002 | 确认 | 维度1 | B
- 位置：articles/10/index.html: Part 1, paragraph 1 (line 54) & backend/content.json: "10".parts[0].paragraphs[1]
- 原文：a witness joined from an international media fellowship
- 改法：a witness joined remotely during her international media fellowship
- 理由：问题成立。fellowship 是身份/资助项目，不是地点，joined from 搭配 fellowship 确实不地道。Flash 改法合理。
- 同步：articles/10/index.html (两处) 与 backend/content.json parts[0].paragraphs[1] 同步修改。

## F005 | 确认 | 维度1 | A
- 位置：articles/10/index.html: Part 2, paragraph 1 (line 78) & backend/content.json: "10".parts[1].paragraphs[1]
- 原文：introduced the informal pattern bounce off: students could bounce proposals off local mentors
- 改法：encouraged them to bounce proposals off local mentors in open workshops
- 理由：问题成立，且应升级为 A。"introduced the informal pattern bounce off" 是典型的 AI 提示词/教学元语言残留，在叙事中不可能出现。Flash 的改法干净利落，确认。
- 同步：articles/10/index.html (两处) 与 backend/content.json parts[1].paragraphs[1] 同步修改。

## F006 | 确认 | 维度1 | B
- 位置：articles/10/index.html: Part 2, paragraph 1 (line 78) & backend/content.json: "10".parts[1].paragraphs[1]
- 原文：about the Jewish people who had once run shops in the district
- 改法：about the Jewish residents who had once run shops in the district
- 理由：问题成立。"the Jewish people" 通常指整个犹太民族，用于描述具体街区的商户确实不准确。但需注意：如改正文，须联动词条 the Jewish people 一并改为 Jewish residents，影响面较大。
- 同步：英文正文、编织译文、纯译文、词条 data-term 及 content.json terms 均需联动调整。

## F007 | 确认 | 维度2 | C
- 位置：articles/10/index.html: Part 1, weave paragraph 0 (line 48) & backend/content.json: "10".parts[0].weaveParagraphs[0]
- 原文：他在消息中承认：“i made it up。”
- 改法：他在消息中承认："I made it up。"
- 理由：问题成立，与 F001 联动。编织译文引号内的 i 应大写为 I。
- 同步：articles/10/index.html weave paragraph 与 backend/content.json weaveParagraphs[0] 同步。

## F008 | 确认 | 维度2 | B
- 位置：articles/10/index.html: Part 1, weave paragraph 1 (line 49) & backend/content.json: "10".parts[0].weaveParagraphs[1]
- 原文：她根据 informed 资料作证
- 改法：她作了 informed 的陈述
- 理由：问题成立。原文 "gave an informed account" 是"作了一番知情的陈述"，不是"根据知情资料作证"。编织译文将 informed 的修饰对象搞错了。Flash 的改法方向正确，微调："她作了 informed 的陈述"更贴原文。
- 同步：articles/10/index.html weave paragraph 与 backend/content.json weaveParagraphs[1] 同步。

## F009 | 改法调整 | 维度2 | B
- 位置：articles/10/index.html: Part 1, weave paragraph 2 (line 50) & backend/content.json: "10".parts[0].weaveParagraphs[2]
- 原文：制片人起初态度 impudently
- 改法：制片人起初表现得十分 impudently
- 理由：问题成立：impudently 是副词，不能直接跟在名词"态度"后面充当表语。但 Flash 的改法"发言十分 impudently"将原文收窄为"发言"，原文是 "spoken impudently"（说话时无礼），改为"表现得十分 impudently"更通用。
- 同步：articles/10/index.html weave paragraph 与 backend/content.json weaveParagraphs[2] 同步。

## F010 | 确认 | 维度2 | B
- 位置：articles/10/index.html: Part 2, weave paragraph 1 (line 73) & backend/content.json: "10".parts[1].weaveParagraphs[1]
- 原文：介绍过去曾在这个街区经营商店的 the Jewish people
- 改法：介绍过去曾在这个街区经营商店的犹太居民
- 理由：问题成立，与 F006 联动。但建议改法不保留英文嵌入词，改为纯中文"犹太居民"（因为一旦正文改为 Jewish residents，编织译文嵌入新词条即可）。
- 同步：与 F006 联动修改。

## F011 | 确认 | 维度2 | C
- 位置：articles/10/index.html: Part 2, weave paragraph 2 (line 74) vs translation paragraph (line 81)
- 原文：编织：没有把它解释成软件按钮 / 纯译文：没有把它臆解为软件操作
- 改法：统一为：没有把它臆解为软件操作
- 理由：问题成立。software action 译为"软件按钮"不准确（action≠按钮），且两处译法不一致。统一为"软件操作"更贴切。
- 同步：articles/10/index.html weave paragraph 与 backend/content.json weaveParagraphs[2] 统一。

## F012 | 确认 | 维度3 | A
- 位置：articles/10/index.html: data-term="i made it up" & backend/content.json: "10".parts[0].terms[6]
- 原文：term: "i made it up"
- 改法：term: "I made it up"
- 理由：问题成立。英语第一人称代词 I 无论在什么位置都必须大写，词条词头也不例外。
- 同步：HTML data-term 属性与 content.json terms[6].term 同步。

## F013 | 改法调整 | 维度3 | C
- 位置：articles/10/index.html: data-term="secured" & backend/content.json: "10".parts[0].terms[21]
- 原文：term: "secured", definition: "取得并保护好"
- 改法：保持 term: "secured"，仍可接受；如统一体例则改为 secure
- 理由：问题方向正确但严重程度应降级为 C。正文中该词以 "had secured" 过去分词形式出现，词条收录过去分词形式在语境教学中并非错误。Flash 的改法建议改释义为"获得并妥善保全；确保"较合理，但这属于体例统一问题（C 级），不属于 B 级"不地道"。
- 同步：如决定统一为原形，需同步改 HTML data-term 与 content.json terms。

## F014 | 改法调整 | 维度3 | C
- 位置：articles/10/index.html: data-term="get addressed" & backend/content.json: "10".parts[1].terms[8]
- 原文：term: "get addressed", definition: "得到处理"
- 改法：保持 "get addressed" 可接受（get + p.p. 是常见教学搭配型），或改为 address
- 理由：问题方向有道理但过于严苛。"get addressed" 作为搭配型词条在英语教学中并非不规范——get + past participle 是重要句型（get married, get involved, get addressed），收录此型有教学价值。如为体例统一可降为 C 级改为 address。严重程度调整为 C。
- 同步：如改为 address，需调整 HTML data-term 和 content.json terms 以及编织译文中的嵌入。

## F015 | 确认 | 维度3 | B
- 位置：articles/10/index.html: data-term="the Jewish people" & backend/content.json: "10".parts[1].terms[18]
- 原文：term: "the Jewish people", definition: "犹太民族"
- 改法：如正文改为 Jewish residents，则词条联动调整；如保留正文不改，则释义补充"（此处指当地犹太居民）"
- 理由：问题成立，与 F006 联动。释义"犹太民族"本身不算错，但语境义确实是指具体街区的居民群体，释义需贴合语境。
- 同步：与 F006 联动。

## F016 | 确认 | 维度3 | C
- 位置：articles/10/index.html: data-term="Indeed" & backend/content.json: "10".parts[1].terms[20]
- 原文：term: "Indeed"
- 改法：term: "indeed"
- 理由：问题成立。普通副词词条词头应小写。
- 同步：HTML data-term 与 content.json terms 同步。

## F018 | 确认 | 维度4 | A
- 位置：articles/10/index.html: data-term="urine", data-pronunciation="ˈjɜːrən"
- 原文：data-pronunciation="ˈjɜːrən"
- 改法：data-pronunciation="ˈjʊrɪn"
- 理由：问题成立。urine 的美音为 /ˈjʊrɪn/，/ɜːr/ 是 nurse/burn 的元音，完全错误。
- 同步：HTML 两处 span 的 data-pronunciation 和 data-tooltip 修正。

## F019 | 确认 | 维度4 | A
- 位置：articles/10/index.html: data-term="informed", data-pronunciation="ˌɪˈnfɔrmd"
- 原文：data-pronunciation="ˌɪˈnfɔrmd"
- 改法：data-pronunciation="ɪnˈfɔrmd"
- 理由：问题成立。重音符应在音节 /fɔːrmd/ 之前，不在 /n/ 之前。无需次重音。属于系统性 in- 前缀切分错误。
- 同步：HTML 两处 span 修正。

## F020 | 确认 | 维度4 | A
- 位置：articles/10/index.html: data-term="informed decisions", data-pronunciation="ˌɪˈnfɔrmd dɪˈsɪʒənz"
- 原文：data-pronunciation="ˌɪˈnfɔrmd dɪˈsɪʒənz"
- 改法：data-pronunciation="ɪnˈfɔrmd dɪˈsɪʒənz"
- 理由：问题成立，与 F019 同源。informed 部分继承同一错误。
- 同步：HTML 两处 span 修正。

## F021 | 确认 | 维度4 | A
- 位置：articles/10/index.html: data-term="injunction", data-pronunciation="ˌɪˈndʒʌŋkʃən"
- 原文：data-pronunciation="ˌɪˈndʒʌŋkʃən"
- 改法：data-pronunciation="ɪnˈdʒʌŋkʃən"
- 理由：问题成立，同一系统性错误。
- 同步：HTML 两处 span 修正。

## F022 | 确认 | 维度4 | A
- 位置：articles/10/index.html: data-term="Indeed", data-pronunciation="ˌɪˈndid"
- 原文：data-pronunciation="ˌɪˈndid"
- 改法：data-pronunciation="ɪnˈdid"
- 理由：问题成立，同一系统性错误。补充：元音应为长元音 /iː/。
- 同步：HTML 两处 span 修正。

## F023 | 确认 | 维度4 | A
- 位置：articles/10/index.html: data-term="ungodly", data-pronunciation="əˈngɔdli"
- 原文：data-pronunciation="əˈngɔdli"
- 改法：data-pronunciation="ʌnˈɡɑdli"
- 理由：问题成立。重音错置形成非法音节头 /ŋg/，且首元音美音应为 /ʌ/ 非 /ə/，主元音美音应为 /ɑː/（cot-caught 合并）。
- 同步：HTML 两处 span 修正。

## F024 | 改法调整 | 维度4 | A
- 位置：articles/10/index.html: data-term="remote control", data-pronunciation="rɪˈmoʊt kəˈntroʊl"
- 原文：data-pronunciation="rɪˈmoʊt kəˈntroʊl"
- 改法：data-pronunciation="rɪˈmoʊt kənˈtroʊl"
- 理由：问题成立。Flash 指出 control 的切分点在 n 之前错误（kəˈntroʊl → kənˈtroʊl），但其描述文本有误——说的是"错置在辅音 n 之前"，实际标注是重音符错置在 n 之后。结论和改法均正确，仅描述表述不精确。
- 同步：HTML 两处 span 修正。

## F025 | 确认 | 维度4 | A
- 位置：articles/10/index.html: data-term="backslash", data-pronunciation="ˈbæˌkslæʃ"
- 原文：data-pronunciation="ˈbæˌkslæʃ"
- 改法：data-pronunciation="ˈbækˌslæʃ"
- 理由：问题成立。次重音错位导致 back 语素被拆散。
- 同步：HTML 两处 span 修正。

## F026 | 确认 | 维度4 | A
- 位置：articles/10/index.html: data-term="upcoming", data-pronunciation="ˈʌˌpkʌmɪŋ"
- 原文：data-pronunciation="ˈʌˌpkʌmɪŋ"
- 改法：data-pronunciation="ˈʌpˌkʌmɪŋ"
- 理由：问题成立。次重音错位拆散 up 语素。
- 同步：HTML 两处 span 修正。

## F027 | 改法调整 | 维度4 | A
- 位置：articles/10/index.html: data-term="designate", data-pronunciation="ˈdezəˌgneɪt"
- 原文：data-pronunciation="ˈdezəˌgneɪt"
- 改法：data-pronunciation="ˈdezɪɡˌneɪt"
- 理由：问题成立。次重音错位且第二音节元音错误（/ə/ 应为 /ɪ/）。Flash 的改法 /ˈdezɪgˌneɪt/ 正确，但应注意使用 IPA 标准的 /ɡ/（U+0261）而非 ASCII g。
- 同步：HTML 两处 span 修正。

## F028 | 确认 | 维度4 | A
- 位置：articles/10/index.html: data-term="impudently", 缺少 data-pronunciation
- 原文：无 data-pronunciation 属性
- 改法：data-pronunciation="ˈɪmpjədəntli", data-pronunciation-label="美音"
- 理由：问题成立。核心生词缺失音标是明确缺陷。
- 同步：HTML 两处 span 补充属性。

## F029 | 确认 | 维度4 | A
- 位置：articles/10/index.html: data-term="rhombus", 缺少 data-pronunciation
- 原文：无 data-pronunciation 属性
- 改法：data-pronunciation="ˈrɑmbəs", data-pronunciation-label="美音"
- 理由：问题成立。Flash 建议音标 /ˈrɑmbəs/ 基本正确，美音长元音标为 /ɑː/ 更规范。
- 同步：HTML 两处 span 补充属性。

## F030 | 确认 | 维度4 | B
- 位置：articles/10/index.html: data-term="BVI", 缺少 data-pronunciation
- 原文：无 data-pronunciation 属性
- 改法：data-pronunciation="ˌbi ˌvi ˈaɪ", data-pronunciation-label="美式字母读音"
- 理由：问题成立。缩写词缺少读音。B 级合理——缩写字母音相对好猜，不如核心生词紧急。
- 同步：HTML 两处 span 补充属性。

## F031 | 确认 | 维度4 | B
- 位置：articles/10/index.html: data-term="Out License", 缺少 data-pronunciation
- 原文：无 data-pronunciation 属性
- 改法：data-pronunciation="ˈaʊt ˈlaɪsəns", data-pronunciation-label="美式逐词读音"
- 理由：问题成立。Flash 给出的音标中 license 标为 /ˌlaɪsəns/（带次重音）不够准确，作为双词短语两个词应各自标注主重音。
- 同步：HTML 两处 span 补充属性。

## F033 | 确认 | 维度5 | C
- 位置：articles/10/index.html: Part 1, usage-band (line 63)
- 原文：`make up` 可表示编造
- 改法：<code>make up</code> 可表示编造
- 理由：问题成立。HTML 中的 Markdown 反引号不会自动渲染为等宽样式。
- 同步：HTML 修改为 <code> 标签，content.json studyBlocks 视情况保留或同步。

## F034 | 确认 | 维度5 | C
- 位置：articles/10/index.html: Part 2, usage-band (lines 89, 91, 93)
- 原文：反引号：`designate A as B`、`an idea`、`cum`
- 改法：将三处反引号替换为 <code> 标签
- 理由：问题成立，同 F033。
- 同步：HTML 三处修改。

## F035 | 改法调整 | 维度6 | B
- 位置：sentences/index.html: #sentence-60 (lines 563-571)
- 原文：They had a big argument, but they managed to make it up.
- 改法：They had a big argument, but they managed to make up. 或 They had a big argument, but they managed to make it up with each other.
- 理由：问题方向正确但严重程度应调整为 B 而非 A。"make it up" 在口语中确实可以不带 with sb 单独使用表示和解（虽然不如 make up 标准），在非正式英语中并非完全错误。但作为教学例句确实应使用更规范的形式。Flash 判为 A 级偏严。
- 同步：仅在 sentences/index.html 修改。

## F038 | 确认 | 维度7 | B
- 位置：articles/10/index.html: Part 2, paragraph 1 (line 78)
- 原文：about the Jewish people who had once run shops in the district
- 改法：about the Jewish residents who had once run shops in the district
- 理由：问题成立，与 F006 重复但从文化维度评估。"the Jewish people" 用于特定街区商户的指称在文化敏感度上确实值得商榷。但需注意：此条与 F006 实质上是同一个问题在不同维度的重复计数，最终计数表中应合并。
- 同步：与 F006 联动。

## F039 | 确认 | 维度8 | C
- 位置：全篇词条词头大小写
- 原文：i made it up / Indeed / Out License 大小写不统一
- 改法：建立规则：普通词小写（indeed），代词 I 恒大写（I made it up），文档引用保持原样（Out License）
- 理由：问题成立。体例确实不统一。但 Out License 我认为应保留原样（见 F017 驳回理由）。
- 同步：联动 F012、F016。

## F040 | 确认 | 维度8 | C
- 位置：全篇词条屈折形态
- 原文：secured / get addressed vs 其它原形词条
- 改法：统一为原形收录或明确体例允许屈折形式
- 理由：问题方向成立但降为 C 级。屈折形式和原形混收是体例不统一的问题，不影响教学内容准确性。
- 同步：联动 F013、F014。

## F041 | 确认 | 维度8 | B
- 位置：articles/10/index.html: Part 2, weave para 1 vs translation para
- 原文：编织：the Jewish people（犹太民族） / 纯译文：犹太居民
- 改法：统一为"犹太居民"
- 理由：问题成立，与 F006/F010 联动。同一页面两种阅读模式下的译法不一致是明确的一致性问题。
- 同步：与 F006 联动。

## F042 | 确认 | 维度8 | C
- 位置：articles/10/index.html: Part 2, weave para 2 vs translation para
- 原文：编织：软件按钮 / 纯译文：软件操作
- 改法：统一为"软件操作"
- 理由：问题成立，与 F011 重复计数。同一维度下属重复条目。
- 同步：与 F011 联动。

## F043 | 确认 | 维度8 | C
- 位置：articles/10/index.html: translation paragraphs (lines 53, 81)
- 原文：纯译文中残留反引号：`whore`、`Out License`
- 改法：去掉反引号或改为中文引号
- 理由：问题成立。纯中文译段中出现 Markdown 反引号不规范。
- 同步：仅 HTML translation 段落修正。

## F044 | 改法调整 | 维度9 | B 【跳过编辑】
- 位置：backend/content.json vs articles/10/index.html: 全篇词条音标字段
- 原文：content.json terms 无 pronunciation 字段
- 改法：在 content.json terms 对象中补充 pronunciation 和 pronunciationLabel 字段
- 理由：问题成立但严重程度调整为 B。这是全站架构设计问题，不仅限于第 10 篇。如 content.json 定位为前端内容的简化后台副本，则是否收录音标取决于产品设计而非"错误"。Flash 定为 A 级过重——数据结构差异是设计选择，不是内容错误。
- 同步：backend/content.json 全站架构级调整。

## F045 | 改法调整 | 维度9 | C 【跳过编辑】
- 位置：backend/content.json vs articles/10/index.html: 中文译文
- 原文：content.json 无 translations 字段
- 改法：在 content.json parts 中补充 translations 数组
- 理由：问题成立但严重程度调整为 C。同 F044，这是数据架构设计问题，不是内容差错。作为排查第 10 篇内容准确性的条目不太恰当——这是全站产品需求，不是第 10 篇特有问题。
- 同步：backend/content.json 全站架构级调整。

## U001 | 确认 | 维度1 | B
- 位置：articles/10/index.html: Part 2, paragraph 0 (line 76) & backend/content.json: "10".parts[1].paragraphs[0]
- 原文：A streaming company claimed it could clean up by turning the scandal into entertainment, but a professional crew was hired to clear and disinfect the office safely.
- 改法：建议采用 Flash 方案A：While a streaming company claimed it could clean up financially by capitalizing on the scandal, the priority on-site was simply to clear and disinfect the office safely.
- 理由：结论明确：clean up 的词条义项是"大赚一笔"，原文意图是用 but 转折强调"虽然有人想发丑闻财，但实际做的是办公室清洁消毒"。逻辑链是通的（赚钱 vs 真正该做的扫除），但 but 的转折过于生硬，母语者会困惑两个分句的逻辑关系。方案A 用 while 转折+补充 financially 更清晰。不需要改词条释义。
- 同步：英文正文、编织译文、纯译文三处同步。

## U002 | 确认 | 维度1 | B
- 位置：articles/10/index.html: Part 2, paragraph 2 (line 80) & backend/content.json: "10".parts[1].paragraphs[2]
- 原文：In licensing, an out-license is an agreement... rather than inventing a software action.
- 改法：简化叙事：The archive also displayed an old register entry labeled "Out License"—a contract granting third-party rights to use intellectual property. Because the entry lacked specifics, curators linked the label directly to the physical agreement.
- 理由：结论明确：正文中插入词典式定义（"In licensing, an out-license is an agreement in which..."）和防混淆声明（"rather than inventing a software action"）确实是 AI 生成痕迹。作为阅读材料，这种百科式定义插入破坏了叙事节奏。Flash 的简化版改法合理，去掉"software action"消歧段后不影响教学。如产品方认为防坑提示有价值，可将此信息移入学习卡片区域。
- 同步：英文正文、编织译文、纯译文三处同步，学习卡片可补充提示。

## O002 | 新增 | 维度3 | B
- 位置：articles/10/index.html: Part 2, paragraph 1, data-term="bounce off"
- 原文：bounce off 词条 definition="向别人试探性提出并听取反馈"
- 改法：建议词条改为 "bounce ... off" 或 "bounce off sb"，释义补充搭配框架
- 理由：标准搭配为 bounce sth off sb，词条仅收录 "bounce off" 丢失了关键的宾语结构。学习者无法从词条本身获知必须有"把某想法"和"向某人"两个论元。学习卡片中正确写了 "bounce an idea off someone"，但词条词头与卡片搭配脱节。
- 同步：HTML data-term 与 content.json terms 同步修改。

## O004 | 新增 | 维度4 | A
- 位置：articles/10/index.html: data-term="ethnicity", data-pronunciation="eˈθnɪsɪti"
- 原文：data-pronunciation="eˈθnɪsɪti"
- 改法：data-pronunciation="eθˈnɪsəti"
- 理由：重音错置：标注为 /eˈθnɪsɪti/（重音在第一个 θ 前），实际美音重音在第二音节 /eθˈnɪsəti/。这是 Flash 遗漏的一处重音系统性错误——重音符在辅音 θ 前面而非音节核心前面。此外末尾音节 /ɪti/ 应为 /əti/。
- 同步：HTML 两处 span 修正。

## O005 | 新增 | 维度1 | B
- 位置：articles/10/index.html: Part 1, English paragraph 0 (line 52)
- 原文：Its trailer used the slur whore as casual entertainment
- 改法：Its trailer used the slur whore as casual entertainment → Its trailer treated the slur "whore" as casual entertainment
- 理由："used ... as casual entertainment" 搭配略生硬——slur 不是被"使用为娱乐"，而是被"当作随便的消遣来处理"。treated ... as 更地道。此外 whore 作为引述的骂人词应加引号标注（虽然教学语境中使用该词本身不算问题，但排版上应标注为引述）。
- 同步：articles/10/index.html 与 content.json paragraphs[0] 同步。
