# CE Content Accuracy QA — 进度

更新：2026-10-29 16:59 CST（Asia/Shanghai）

## 已完成
| 范围 | 提交 | 结果 |
|------|------|------|
| 文章 10（试点） | 5c31d24 | 38 applied / 6 skipped |
| 文章 01–03（Batch-A） | 441363d | 38 applied / 39 deferred(IPA) |
| 缺音标 05,07–09,11–18 | a79f6d8 | missing AmE IPA |
| 缺音标 04,06 | 51df403 | missing AmE IPA |
| 文章 06–09（Batch-B） | a22eaad | 13 applied / 37 deferred |
| 文章 04/05/12/13（Batch-C） | ff9663e | 15 applied / 53 deferred |
| IPA packs 1–7 确认 + apply 脚本 | 3eba6c7 | 246 confirmed（未应用到 HTML） |
| 文章 11/14–16（Batch-D） | f7e6074 | 27 applied |
| 文章 17–20（Batch-E） | pending | ~22 applied |

## 进行中
- **Batch-F**：21–23 + sentences（agy-ce-qa-Fr）

## 排队
- F：21–23 + sentences/UI
- IPA 集中应用到 HTML
- 合并 content-patches；回归；PR/preview

## 约束
仅分支 qa/content-accuracy；不上 master/生产；并行禁写 content.json。
