# CE Content Accuracy QA — 进度

更新：2026-10-29 16:33 CST（Asia/Shanghai）

## 已完成
| 范围 | 提交 | 结果 |
|------|------|------|
| 文章 10（试点） | 5c31d24 | 38 applied / 6 skipped |
| 文章 01–03（Batch-A） | 441363d | 38 applied / 39 deferred(IPA) |
| 缺音标 05,07–09,11–18 | a79f6d8 | missing AmE IPA |
| 缺音标 04,06 | 51df403 | missing AmE IPA |
| 文章 06–09（Batch-B） | pending commit | 13 applied / 37 deferred |

## 进行中
- **Batch-C**：04、05、12、13（agy-ce-qa-Cr）正在改 HTML
- IPA stress 确认 packs 1–4 完成（几乎全 fix）；5–7 进行中

## 排队
- D：11、14–16
- E：17–20
- F：21–23 + sentences/UI
- 合并 content-patches；回归；PR/preview

## 约束
仅分支 qa/content-accuracy；不上 master/生产；并行禁写 content.json。
