# 简报 · Batch-F（文章 21–23 + sentences + UI）

**时间**：2026-10-29 17:25 CST（Asia/Shanghai）

**范围**：articles/21–23、sentences/index.html；UI（index.html / app.js / services.js / reading-modes.js / favorites）已抽查，未见需改项。

**流程**：Gemini 3.8 Flash High 同会话排查→审定→直接改。

**结果**：24 applied（另执行器落盘后微调 2 处编织标点/「的」字）。

## 按严重度
- A：9（音素/非法长音、词条大小写、例句错译）
- B：13（编织搭配、英中对应、多余 strong、元话语）
- C：1（标点流畅）
- UI：0

## 样例（原文 → 改后 + 理由）
- autonomously：ɔːˈtɑːnəməsli → ɔˈtɑnəməsli（去掉非 ɜːr 长音符号）
- doxx：有人可能据此 doxx。→ …doxx 他们。（及物动词补宾语）
- outburst：他随即 outburst → 对方随即来了一场 outburst（名词不作动词）
- round up to：四舍五入 → 向上舍入（数学义）
- tinted spectacles：rose-tinted spectacles → tinted spectacles（去掉「盲目乐观」义，与「有色眼镜/偏见」一致）；并删除 AI 释义批注
- make it up → make up（与和解义例句一致）
- ascribe：ascribe 于… → ascribe 到…上（避免「归因于于」）

## 同步
HTML 已改；`backend/content.json` 已由 `qa/sync_html_to_content.py` 按 HTML 为源同步（全站 01–23 比对后残差 0）。

分支：`qa/content-accuracy`（未合 master / 未上生产）。
