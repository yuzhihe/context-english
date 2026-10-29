# Context English 内容准确性检查 · 总报告

**完成时间**：2026-10-29 17:25 CST（Asia/Shanghai）  
**分支**：`qa/content-accuracy`（仅预览；**未合 master / 未上生产**）  
**模型**：全程 Gemini 3.8 Flash High（同会话排查→审定→修改）

## 范围
| 项 | 状态 |
|----|------|
| 文章 01–23 | 已审改 |
| sentences/index.html | 已审改（7+1 条） |
| UI 文案 | 已抽查，无改动 |
| 音标重音（01–20） | 已集中应用（490 span） |
| content.json 与 HTML 同步 | 已同步；比对残差 0 |

## 修改量（内容条目，不含 IPA 重音）
| 批次 | 范围 | applied |
|------|------|--------:|
| 试点 | 文章 10 | 38 |
| A | 01–03 | 38 |
| B | 06–09 | 13 |
| C | 04/05/12/13 | 15 |
| D | 11/14–16 | 27 |
| E | 17–20 | ~22 |
| F | 21–23 + sentences | 24 |
| **合计** | | **约 177** |

另：**IPA 重音** 01–20 共替换 **490** 处 span（程序扫描 + Flash 确认 packs 1–7）。21–23 扫描无可疑重音；全站非法长音 `ː`（除 `ɜːr`）为 **0**。

## 主要错误类型与改法
1. **音标**：重音跨音节、音素错误、缺标、非 ɜːr 长音 → 按美式规范改；同步 tooltip/aria。
2. **编织中文**：缺宾语、名词当动词、介词重叠、英中单复数不一致 → 改 weave，保留教学词条。
3. **词条本身**：大小写、释义/用法与例句不一致 → **正文 + data-term/definition 一起改**。
4. **例句页**：错译（四舍五入/向上舍入）、时序、rose-tinted 与「偏见」冲突、残留 `<strong>`/AI 批注。
5. **教学痕迹**：删除大纲式/元话语残留。

## 代表性样例（原文 → 改后）
- executive：ɪˈgzekjətɪv → ɪgˈzekjətɪv（重音归音节）
- autonomously：ɔːˈtɑːnəməsli → ɔˈtɑnəməsli（去非法长音）
- doxx：据此 doxx。→ 据此 doxx 他们。
- round up to：四舍五入 → 向上舍入
- rose-tinted spectacles → tinted spectacles（对齐「有色眼镜」）
- Square Feet → square feet
- 微 perturbation 化 → 微小 perturbation

## 规则执行（懂事长定）
- a. 词条默认教学设计；只查句中用法/自然度  
- b. 例句数量/难度不进清单  
- c. 音标美式；除 ɜːr 不加 `ː`  
- 词条问题：正文与词条同改  
- 两份内容：以 HTML 为准同步进 `content.json`

## 预览与上线
- PR：https://github.com/yuzhihe/context-english/pull/8
- 预览：https://pr-8.d2rbq2y3lpbw0o.amplifyapp.com
- Amplify Web Preview：**SUCCESS**（未合 master）  
- **等懂事长明确说「上线」再合并 master。**  
- 回滚：合并前用当前 master；合并后可用合并前 commit / 既有稳定标签策略。

## 遗留
- UI 无实质性错字；若后续改文案风格属产品决策，不在本 PR。  
- 音频文件未重录（仅改了页面音标文本）。  
- 部分早期 deferred 重音已由 IPA 集中通道消化；无未关闭的 A 级阻塞项。
