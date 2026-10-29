# 简报 batch-1 · 第 10 篇（Law and Public Life）

时间：2026-10-29 约 15:25（北京时间）
分支：`qa/content-accuracy`｜回滚：`ce-stable-20261029-1431`

## 结果
- 按试点确认清单修改：**applied 38**，skipped 6，blocked 0（共 44 条）
- 已同步：`articles/10/index.html`、`backend/content.json` 键 `"10"`、`sentences/index.html`（1 条例句）
- 跳过：F013/F014/F039/F040（体例可接受）、F044/F045（架构字段，不改 schema）
- agy fix-10 会话停滞约 9 分钟几乎未改正文，改由编排脚本按 `qa/10/to-fix.json` 落地

## 样例（原文 → 改后（一句理由））
- he admitted … i made it up. → … "I made it up."（I 必须大写，引述加引号）
- introduced the informal pattern bounce off… → encouraged them to bounce proposals off…（去掉教学元语言 / AI 痕迹）
- the Jewish people who had once run shops → Jewish residents who…（指街区居民，不是整个民族）
- /ˌɪˈnfɔrmd/ → /ɪnˈfɔrmd/（重音符号位置）
- urine /ˈjɜːrən/ → /ˈjʊrɪn/（元音标错）
- `make up` → <code>make up</code>（页面露出 Markdown 反引号）
- They managed to make it up. → … make up.（教学例句用更规范形式）

## 并行进度（其他）
- batch-A：第 01–03 篇同会话审改中（agy-ce-qa-batch-A）
- batch-B：第 06–09、11 篇同会话审改中（agy-ce-qa-batch-B）
- 音标全站扫描已完成：约 251 处可疑重音（01–19），待集中确认修改
- 下一批：04–05、12–16 等

## 附件
- `qa/10/to-fix.json`、`qa/10/fix-result.json`、`qa/10/fix-result.md`
- `qa/ipa/stress-scan.json`
