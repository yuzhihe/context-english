# Batch-C 问题清单（04、05、12、13）

同一 Gemini 3.8 Flash High 会话排查→审定→已直接修改 HTML。音标仅重音位置问题按策略记入清单并 defer_to_ipa_pass=true（本批不改这些音标）。

## 文章 04（15 条）
- 严重度 {'A': 4, 'B': 11}；审定 {'确认': 15}；defer_ipa=8；维度分布 {4: 10, 2: 2, 1: 1, 3: 2}

- [A/维4] ISSUE-04-001: <span class="vocab" ... data-term="sparge" data-definitio... → 补齐美音主重音符号 ˈspɑrdʒ，同步 data-pronunciation、data-tooltip、aria...（单音节词条 sparge 缺失主重音符号，导致音标格式与其他词条不一致，悬浮提示与读音标注不规范，本批次予以补齐。）
- [A/维4] ISSUE-04-002: <span class="vocab" ... data-term="sparge water" data-def... → 补齐首词重音并修正读音类型标签：ˈspɑrdʒ ˈwɔtər，data-pronunciation-label="...（多词短语 sparge water 首词缺失重音，且读音标签误标为单项“美音”，应修正为“美式逐词读音”并补齐重音。）
- [A/维2] ISSUE-04-003: 接近市区时，一支庞大的 motorcade 从我们身旁驶过，预示某位要员到来。</p> → 接近市区时，一支庞大的 motorcade 从我们身旁驶过，预示某位要员到来。这座城市展现出它独特的魅力，将工业历...（英文段末尾包含 "The city manifested its unique charm, a blend of industria...）
- [B/维2] ISSUE-04-004: 我们用一张崭新的钞票付给了柜员，然后将行李塞进后备箱。 → 出发前，我们在银行由柜员兑换了现金，递给我们一张崭新的钞票，然后将行李塞进后备箱。（英文原文为 "where a teller exchanged our cash and handed us a crisp bank...）
- [A/维1] ISSUE-04-005: We studied an infographic at a visitor center and bounce ... → We studied an infographic at a visitor center to bounce i...（全文为过去时叙事（studied, hoped, drove, decided），and 后直接接动词原形 bounce 构成时态冲突...）
- [B/维3] ISSUE-04-006: <span class="vocab" ... data-term="workshop" data-definit... → 将 definition 修正为“工坊/手工作坊”，同步 data-tooltip、aria-label 与 co...（语境为 "a quaint workshop that served as a showcase for local art"（展示当...）
- [B/维3] ISSUE-04-007: <span class="vocab" ... data-term="ramp" data-definition=... → 将 definition 修正为“匝道/坡道”，同步 data-tooltip、aria-label 与 cont...（原文为 "exit ramp"（高速出口匝道），同段已将 gradient 释义为“斜坡”，两词均释为“斜坡”产生歧义且不精确；调整为...）
- [B/维4] ISSUE-04-D01: banknote | ˈbæˌŋknoʊt → ˈbæŋkˌnoʊt（次重音置于辅音丛 ŋkn 之间（ˈbæˌŋknoʊt），标准音节划分应为 ˈbæŋkˌnoʊt。仅重音符号位置问题，defer_to_...）
- [B/维4] ISSUE-04-D02: workshop | ˈwɜːrˌkʃɑp → ˈwɜːrkˌʃɑp（次重音置于辅音丛 kʃ 之间（ˈwɜːrˌkʃɑp），标准音节划分应为 ˈwɜːrkˌʃɑp。仅重音符号位置问题，defer_to_i...）
- [B/维4] ISSUE-04-D03: tempo | ˈteˌmpoʊ → ˈtempoʊ（次重音置于辅音丛 mp 之间（ˈteˌmpoʊ），单重音单词不应拆分辅音丛。仅重音符号位置问题，defer_to_ipa_pass=t...）
- [B/维4] ISSUE-04-D04: simplistic | sɪˈmplɪstɪk → sɪmˈplɪstɪk（主重音置于辅音丛 mpl 之间（sɪˈmplɪstɪk），标准音节划分应为 sɪmˈplɪstɪk。仅重音符号位置问题，defer_t...）
- [B/维4] ISSUE-04-D05: misconception | mɪskəˈnsepʃən → ˌmɪskənˈsepʃən（主重音置于辅音丛 ns 之间（mɪskəˈnsepʃən），标准音节划分应为 ˌmɪskənˈsepʃən。仅重音符号位置问题，def...）
- [B/维4] ISSUE-04-D06: checkmate | ˈtʃeˌkmeɪt → ˈtʃekˌmeɪt（次重音置于辅音丛 km 之间（ˈtʃeˌkmeɪt），标准音节划分应为 ˈtʃekˌmeɪt。仅重音符号位置问题，defer_to_i...）
- [B/维4] ISSUE-04-D07: embankment | eˈmbæŋkmənt → ɪmˈbæŋkmənt（主重音置于辅音丛 mb 之间（eˈmbæŋkmənt），标准音节划分应为 ɪmˈbæŋkmənt 或 emˈbæŋkmənt。仅重音符...）
- [B/维4] ISSUE-04-D08: departmental | dɪˌpɑˈrtmenəl → ˌdipɑrtˈmentəl（重音符号置于辅音丛 rtm 之间，且尾音脱落 t（dɪˌpɑˈrtmenəl）。仅重音/次重音系统性批次待统一，defer_to_ip...）

## 文章 05（12 条）
- 严重度 {'B': 12}；审定 {'确认': 12}；defer_ipa=11；维度分布 {2: 1, 4: 11}

- [B/维2] ISSUE-05-001: 这所大学享有崇高 prestige，除了标准课程，还提供 ample 的研究机会，other than 标准课业；... → 这所大学享有崇高 prestige，在常规课业之外，还提供 ample 的研究机会，other than cour...（前半句“除了标准课程”与后半句“other than 标准课业”在同一分句中机械复述，语义重复；将前半句调整为“在常规课业之外”，衔接...）
- [B/维4] ISSUE-05-D01: confusing | kəˈnfjuzɪŋ → kənˈfjuzɪŋ（主重音置于辅音丛 nfj 之间（kəˈnfjuzɪŋ），标准划分应为 kənˈfjuzɪŋ。defer_to_ipa_pass=true。）
- [B/维4] ISSUE-05-D02: unfurl | əˈnfɜːrl → ʌnˈfɜːrl（主重音置于辅音丛 nf 之间（əˈnfɜːrl），标准划分应为 ʌnˈfɜːrl。defer_to_ipa_pass=true。）
- [B/维4] ISSUE-05-D03: charismatic | kerɪˈzmætɪk → ˌkerɪzˈmætɪk（主重音置于辅音丛 zm 之间（kerɪˈzmætɪk），标准划分应为 ˌkerɪzˈmætɪk。defer_to_ipa_pass=t...）
- [B/维4] ISSUE-05-D04: inhabitants | ɪˈnhæbətənts → ɪnˈhæbətənts（主重音置于辅音丛 nh 之间（ɪˈnhæbətənts），标准划分应为 ɪnˈhæbətənts。defer_to_ipa_pass=...）
- [B/维4] ISSUE-05-D05: designated | ˈdezɪˌgneɪtɪd → ˈdezɪgˌneɪtɪd（次重音置于辅音丛 gn 之间（ˈdezɪˌgneɪtɪd），标准划分应为 ˈdezɪgˌneɪtɪd。defer_to_ipa_pas...）
- [B/维4] ISSUE-05-D06: outsmart | ˈaʊˌtsmɑrt → ˌaʊtˈsmɑrt（次重音置于辅音丛 tsm 之间（ˈaʊˌtsmɑrt），标准划分应为 ˌaʊtˈsmɑrt。defer_to_ipa_pass=true。）
- [B/维4] ISSUE-05-D07: income up | ˈɪˌnkʌm ˈʌp → ˈɪnkʌm ˈʌp（次重音置于辅音丛 nk 之间（ˈɪˌnkʌm ˈʌp），标准划分应为 ˈɪnkʌm ˈʌp。defer_to_ipa_pass=true。）
- [B/维4] ISSUE-05-D08: backslash | ˈbæˌkslæʃ → ˈbækˌslæʃ（次重音置于辅音丛 ksl 之间（ˈbæˌkslæʃ），标准划分应为 ˈbækˌslæʃ。defer_to_ipa_pass=true。）
- [B/维4] ISSUE-05-D09: hashtag | ˈhæˌʃtæg → ˈhæʃˌtæg（次重音置于辅音丛 ʃt 之间（ˈhæˌʃtæg），标准划分应为 ˈhæʃˌtæg。defer_to_ipa_pass=true。）
- [B/维4] ISSUE-05-D10: extortion | eˈkstɔrʃən → ɪkˈstɔrʃən（主重音置于辅音丛 kst 之间（eˈkstɔrʃən），标准划分应为 ɪkˈstɔrʃən。defer_to_ipa_pass=true。）
- [B/维4] ISSUE-05-D11: carcinogen | kɑˈrsɪnədʒən → kɑrˈsɪnədʒən（主重音置于辅音丛 rs 之间（kɑˈrsɪnədʒən），且美音重音在第二音节（kɑrˈsɪnədʒən）。defer_to_ipa_...）

## 文章 12（23 条）
- 严重度 {'A': 3, 'B': 20}；审定 {'确认': 23}；defer_ipa=19；维度分布 {2: 3, 1: 1, 4: 19}

- [A/维2] ISSUE-12-001: 同一管道还把过期 satellite imagery 附到新案例上。诺拉把这项调查排在原定周五的精美演示 ahea... → 同一管道还把过期 satellite imagery 附到新案例上。诺拉把这项调查排在 ahead of 原定周五...（英文短语 ahead of 末尾的介词 of 悬空于句末无宾语（其宾语被提前），语法不通；调整为“挪到了 ahead of 原定周五的...）
- [A/维2] ISSUE-12-002: 安装在充电器 in close proximity to 的传感器给出更干净的读数， → 安装在 in close proximity to 充电器位置的传感器给出更干净的读数，（英文介词短语 in close proximity to 末尾的 to 悬空无宾语（充电器被前置），破坏语序；调整为介词宾语紧随短语，...）
- [A/维2] ISSUE-12-003: 测试图像中的人物只有在同意且用途允许时才能被 identifiable。 → 测试图像中的人物只有在同意且用途允许时才是 identifiable 的。（identifiable 为形容词（可识别的），中文“被”字不能直接接英文形容词（“被 identifiable”属于生硬中英夹杂语病...）
- [B/维1] ISSUE-12-004: Their <span class="vocab" ... data-term="Generative adver... → Their <span class="vocab" ... data-term="generative adver...（generative adversarial networks 在限定词 Their 之后为普通技术名词短语，句中首字母不应大写；正文...）
- [B/维4] ISSUE-12-D01: forecast | ˈfɔˌrkæst → ˈfɔrˌkæst（次重音置于辅音丛 rk 之间（ˈfɔˌrkæst），标准划分应为 ˈfɔrˌkæst。defer_to_ipa_pass=true。）
- [B/维4] ISSUE-12-D02: synthetic | sɪˈnθetɪk → sɪnˈθetɪk（主重音置于辅音丛 nθ 之间（sɪˈnθetɪk），标准划分应为 sɪnˈθetɪk。defer_to_ipa_pass=true。）
- [B/维4] ISSUE-12-D03: composite index | kəˈmpɑzət ˈɪndeks → kəmˈpɑzət ˈɪndeks（主重音置于辅音丛 mp 之间（kəˈmpɑzət），标准划分应为 kəmˈpɑzət。defer_to_ipa_pass=true。）
- [B/维4] ISSUE-12-D04: gain insights into | ˈgeɪn ˈɪˌnsaɪts ˈɪntu → ˈgeɪn ˈɪnˌsaɪts ˈɪntu（次重音置于辅音丛 ns 之间（ˈɪˌnsaɪts），标准划分应为 ˈɪnˌsaɪts。defer_to_ipa_pass=true。）
- [B/维4] ISSUE-12-D05: syntax | ˈsɪˌntæks → ˈsɪnˌtæks（次重音置于辅音丛 nt 之间（ˈsɪˌntæks），标准划分应为 ˈsɪnˌtæks。defer_to_ipa_pass=true。）
- [B/维4] ISSUE-12-D06: straightforward | ˈstreɪˈtfɔrwərd → ˌstreɪtˈfɔrwərd（主重音置于辅音丛 tf 之间（ˈstreɪˈtfɔrwərd），标准划分应为 ˌstreɪtˈfɔrwərd。defer_to_ipa...）
- [B/维4] ISSUE-12-D07: dictate | dɪˈkteɪt → ˈdɪkteɪt（主重音置于辅音丛 kt 之间（dɪˈkteɪt），标准划分应为 ˈdɪkteɪt。defer_to_ipa_pass=true。）
- [B/维4] ISSUE-12-D08: imperative | ˌɪˈmperətɪv → ɪmˈperətɪv（主重音置于辅音丛 mp 之间（ˌɪˈmperətɪv），标准划分应为 ɪmˈperətɪv。defer_to_ipa_pass=true。）
- [B/维4] ISSUE-12-D09: expose | ɪˈkspoʊz → ɪkˈspoʊz（主重音置于辅音丛 ksp 之间（ɪˈkspoʊz），标准划分应为 ɪkˈspoʊz。defer_to_ipa_pass=true。）
- [B/维4] ISSUE-12-D10: enrich | eˈnrɪtʃ → ɪnˈrɪtʃ（主重音置于辅音丛 nr 之间（eˈnrɪtʃ），标准划分应为 ɪnˈrɪtʃ。defer_to_ipa_pass=true。）
- [B/维4] ISSUE-12-D11: invoke | ˌɪˈnvoʊk → ɪnˈvoʊk（主重音置于辅音丛 nv 之间（ˌɪˈnvoʊk），标准划分应为 ɪnˈvoʊk。defer_to_ipa_pass=true。）
- [B/维4] ISSUE-12-D12: onboard charger | ˈɑˌnbɔrd ˈtʃɑrdʒər → ˈɑnˌbɔrd ˈtʃɑrdʒər（次重音置于辅音丛 nb 之间（ˈɑˌnbɔrd），标准划分应为 ˈɑnˌbɔrd。defer_to_ipa_pass=true。）
- [B/维4] ISSUE-12-D13: in close proximity to | ɪn ˈkloʊs prɑˈksɪməti tə → ɪn ˈkloʊs prɑkˈsɪməti tə（主重音置于辅音丛 ks 之间（prɑˈksɪməti），标准划分应为 prɑkˈsɪməti。defer_to_ipa_pass=true。）
- [B/维4] ISSUE-12-D14: infrequent | ˌɪˈnfrikwənt → ɪnˈfrikwənt（主重音置于辅音丛 nfr 之间（ˌɪˈnfrikwənt），标准划分应为 ɪnˈfrikwənt。defer_to_ipa_pass=...）
- [B/维4] ISSUE-12-D15: emphatic | eˈmfætɪk → emˈfætɪk（主重音置于辅音丛 mf 之间（eˈmfætɪk），标准划分应为 emˈfætɪk。defer_to_ipa_pass=true。）
- [B/维4] ISSUE-12-D16: time-consuming | ˈtaɪm kəˈnsumɪŋ → ˈtaɪm kənˈsumɪŋ（主重音置于辅音丛 ns 之间（kəˈnsumɪŋ），标准划分应为 kənˈsumɪŋ。defer_to_ipa_pass=true。）
- [B/维4] ISSUE-12-D17: orthogonal direction | ɔˈrθɔgənəl dərˈekʃən → ɔrˈθɑgənəl dərˈekʃən（主重音置于辅音丛 rθ 之间（ɔˈrθɔgənəl），标准划分应为 ɔrˈθɑgənəl。defer_to_ipa_pass=true。）
- [B/维4] ISSUE-12-D18: on an ongoing basis | ˈɑn ən ˈɑˌngoʊɪŋ ˈbeɪsəs → ˈɑn ən ˈɑnˌgoʊɪŋ ˈbeɪsəs（次重音置于辅音丛 ng 之间（ˈɑˌngoʊɪŋ），标准划分应为 ˈɑnˌgoʊɪŋ。defer_to_ipa_pass=true。）
- [B/维4] ISSUE-12-D19: timeframe | ˈtaɪˌmfreɪm → ˈtaɪmˌfreɪm（次重音置于辅音丛 mfr 之间（ˈtaɪˌmfreɪm），标准划分应为 ˈtaɪmˌfreɪm。defer_to_ipa_pass=t...）

## 文章 13（18 条）
- 严重度 {'A': 2, 'B': 16}；审定 {'确认': 18}；defer_ipa=15；维度分布 {1: 1, 2: 1, 8: 1, 4: 15}

- [A/维1] ISSUE-13-001: As an engineer tried to pull up the record, a <span class... → As an engineer tried to pull up the record, a <span class...（hot take 为普通名词词组，非专有名词，在句中不应首字母大写；词条与正文同步统一为小写 hot take。）
- [A/维2] ISSUE-13-002: 一名工程师试图<span class="vocab" ... data-term="pull up" ...>pu... → 一名工程师试图 <span class="vocab" ... data-term="pull up" ...>p...（编织译文插入词条时漏掉了“这种博”或“吸引”，遗留了无动词搭配的残缺碎片“Hot take眼球的仓促评论”，语意不通；予以修正并补齐中...）
- [B/维8] ISSUE-13-003: Hot take → hot take（content-patches.json 中通过 upsert 将 oldTerm "Hot take" 更新为 "hot take"...）
- [B/维4] ISSUE-13-D01: configure | kəˈnfɪgjər → kənˈfɪgjər（主重音置于辅音丛 nf 之间（kəˈnfɪgjər），标准划分应为 kənˈfɪgjər。defer_to_ipa_pass=true。）
- [B/维4] ISSUE-13-D02: postpone | poʊˈstpoʊn → poʊstˈpoʊn（主重音置于辅音丛 stp 之间（poʊˈstpoʊn），标准划分应为 poʊstˈpoʊn。defer_to_ipa_pass=true。）
- [B/维4] ISSUE-13-D03: fallback | ˈfɔˌlbæk → ˈfɔlˌbæk（次重音置于辅音丛 lb 之间（ˈfɔˌlbæk），标准划分应为 ˈfɔlˌbæk。defer_to_ipa_pass=true。）
- [B/维4] ISSUE-13-D04: interpreter | ˌɪˈntɜːrprətər → ɪnˈtɜːrprətər（主重音置于辅音丛 nt 之间（ˌɪˈntɜːrprətər），标准划分应为 ɪnˈtɜːrprətər。defer_to_ipa_pa...）
- [B/维4] ISSUE-13-D05: configuration | kəˌnfɪgjərˈeɪʃən → kənˌfɪgjərˈeɪʃən（次重音置于辅音丛 nf 之间（kəˌnfɪgjərˈeɪʃən），标准划分应为 kənˌfɪgjərˈeɪʃən。defer_to_i...）
- [B/维4] ISSUE-13-D06: input method | ˈɪˌnpʊt ˈmeθəd → ˈɪnˌpʊt ˈmeθəd（次重音置于辅音丛 np 之间（ˈɪˌnpʊt），标准划分应为 ˈɪnˌpʊt。defer_to_ipa_pass=true。）
- [B/维4] ISSUE-13-D07: exclusive | ɪˈksklusɪv → ɪkˈsklusɪv（主重音置于辅音丛 kskl 之间（ɪˈksklusɪv），标准划分应为 ɪkˈsklusɪv。defer_to_ipa_pass=true。）
- [B/维4] ISSUE-13-D08: encompass | eˈnkʌmpəs → ɪnˈkʌmpəs（主重音置于辅音丛 nk 之间（eˈnkʌmpəs），标准划分应为 ɪnˈkʌmpəs。defer_to_ipa_pass=true。）
- [B/维4] ISSUE-13-D09: compelling | kəˈmpelɪŋ → kəmˈpelɪŋ（主重音置于辅音丛 mp 之间（kəˈmpelɪŋ），标准划分应为 kəmˈpelɪŋ。defer_to_ipa_pass=true。）
- [B/维4] ISSUE-13-D10: compel | kəˈmpel → kəmˈpel（主重音置于辅音丛 mp 之间（kəˈmpel），标准划分应为 kəmˈpel。defer_to_ipa_pass=true。）
- [B/维4] ISSUE-13-D11: consideration | kəˌnsɪdərˈeɪʃən → kənˌsɪdərˈeɪʃən（次重音置于辅音丛 ns 之间（kəˌnsɪdərˈeɪʃən），标准划分应为 kənˌsɪdərˈeɪʃən。defer_to_ipa...）
- [B/维4] ISSUE-13-D12: misfortune | mɪˈsfɔrtʃən → mɪsˈfɔrtʃən（主重音置于辅音丛 sf 之间（mɪˈsfɔrtʃən），标准划分应为 mɪsˈfɔrtʃən。defer_to_ipa_pass=true。）
- [B/维4] ISSUE-13-D13: augmentation | ˌɑgmeˈnteɪʃən → ˌɑgmenˈteɪʃən（主重音置于辅音丛 nt 之间（ˌɑgmeˈnteɪʃən），标准划分应为 ˌɑgmenˈteɪʃən。defer_to_ipa_pas...）
- [B/维4] ISSUE-13-D14: framework | ˈfreɪˌmwɜːrk → ˈfreɪmˌwɜːrk（次重音置于辅音丛 mw 之间（ˈfreɪˌmwɜːrk），标准划分应为 ˈfreɪmˌwɜːrk。defer_to_ipa_pass=...）
- [B/维4] ISSUE-13-D15: access management | ˈæˌkses ˈmænədʒmənt → ˈækˌses ˈmænədʒmənt（次重音置于辅音丛 ks 之间（ˈæˌkses），标准划分应为 ˈækˌses。defer_to_ipa_pass=true。）
