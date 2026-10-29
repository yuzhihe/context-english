# 简报 · Batch-D（文章 11、14、15、16）

**时间**：2026-10-29 16:59 CST（Asia/Shanghai）

**范围**：articles/11、14、15、16；Flash High 同会话排查→审定→改。

**结果**：27 条全部 applied（0 deferred）

## 按篇
- **11**：7（大小写/音素 ɡ→g、多词读音标签、编织）
- **14**：10（专名小写、e-commerce 写法、编织）
- **15**：4（sake 释义、avatar 小写）
- **16**：6（lives 音标、kart 重音、reach out 标签、编织间距）

## 样例（已改）
- Aggregators → aggregators，ipa ˈæɡrəˌɡeɪtərz → ˈægrəˌgeɪtərz（句中非专名；去掉 IPA 特殊 g）
- navigate an E Commerce site → navigate an e-commerce site
- sake：释义「为了」→「缘故；起见」
- Avatar → avatar（普通名词）
- innocent lives：ˈlɪvz → ˈlaɪvz（lives 名词读音）
- kart：补主重音 ˈkɑrt
- as required for / all the way：编织译文去语义堆叠、补空格

## 同步
HTML 已改；`qa/batch-D/content-patches.json` 待合并。

分支：`qa/content-accuracy`（未合 master）。
