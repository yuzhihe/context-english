# 简报 · 全站音标重音集中改（01–20）

**时间**：2026-10-29 17:00 CST（Asia/Shanghai）

**来源**：qa/ipa/stress-scan.json（251）→ Flash 确认 packs 1–7（246 全 fix）→ `qa/apply_ipa_stress.py`

**结果**：HTML 共替换 **490** 处 span（词条在英文/编织各出现一次）。21–23 留给 Batch-F 结束后补扫。

## 改法
多数为重音符号跨音节边界移动（如 kəˈmplaɪəns → kəmˈplaɪəns；ɪˈgzekjətɪv → ɪgˈzekjətɪv），符合美式音节划分。同步 data-pronunciation / data-tooltip / aria-label。未改 content.json（JSON 无音标字段）。

## 样例
- executive：ɪˈgzekjətɪv → ɪgˈzekjətɪv
- compliance：kəˈmplaɪəns → kəmˈplaɪəns
- embark on：eˈmbɑrk → emˈbɑrk
- godsend：ˈgɑˌdsend → ˈgɑdˌsend

非法长音符号检查：0。

分支：`qa/content-accuracy`（未合 master）。
