#!/usr/bin/env python3
"""Build a compact offline English multi-sense lexicon for Context English (assets/lexicon.json)
from ECDICT (https://github.com/skywind3000/ECDICT) + curated modern/slang overrides.

Usage:
  python -X utf8 scripts/build_lexicon.py --ecdict <path-to-ecdict.csv>
"""
from __future__ import annotations

import argparse
import csv
import json
import pathlib
import re
from bs4 import BeautifulSoup

ROOT = pathlib.Path(__file__).resolve().parent.parent
ARTICLES_DIR = ROOT / "articles"
OUT_PATH = ROOT / "assets" / "lexicon.json"

POS_RE = re.compile(r"^([a-z]{1,6}\.)\s*(.*)$")
TAG_MAP = {
    "口": "口语",
    "俚": "俚语",
    "俗": "俗语",
    "书": "书面",
    "正": "正式",
    "非正式": "口语",
    "美": "美式",
    "英": "英式",
    "网": "网络",
    "古": "旧/古",
}
EXCHANGE_MAP = {"0": "lemma", "p": "过去式", "d": "过去分词", "i": "现在分词", "3": "三单", "s": "复数", "r": "比较级", "t": "最高级"}

# Curated high-frequency / spoken / slang senses for words where ECDICT or article glosses miss key modern usage.
CURATED: dict[str, dict] = {
    "solid": {
        "s": [
            {"p": "adj.", "zh": "固体的；坚硬的；实心的", "r": ""},
            {"p": "adj.", "zh": "扎实的；可靠的；稳健的", "r": ""},
            {"p": "adj.", "zh": "纯色的（无花纹）；连续的（时间）", "r": ""},
            {"p": "adj.", "zh": "靠谱的；够意思的；很棒的", "r": "口语"},
            {"p": "n.", "zh": "帮大忙（do sb a solid）", "r": "俚语"},
        ]
    },
    "vet": {
        "s": [
            {"p": "v.", "zh": "审查；审核；仔细排查（背景/方案）", "r": ""},
            {"p": "n.", "zh": "兽医（veterinarian 的简称）", "r": "口语"},
            {"p": "n.", "zh": "退伍军人；老手（veteran 的简称）", "r": "口语"},
        ]
    },
    "stall": {
        "s": [
            {"p": "n.", "zh": "货摊；摊位；隔间（厕所/淋浴间）；马厩", "r": ""},
            {"p": "v.", "zh": "（引擎）熄火；（飞机）失速；（进程）停滞", "r": ""},
            {"p": "v.", "zh": "拖延时间；敷衍搪塞（stall for time）", "r": "口语"},
        ]
    },
    "seal": {
        "s": [
            {"p": "n.", "zh": "海豹", "r": ""},
            {"p": "n.", "zh": "印章；封条；密封件", "r": ""},
            {"p": "v.", "zh": "密封；封口；盖章；决定（结局）", "r": ""},
            {"p": "phr.", "zh": "敲定交易/协议（seal the deal）", "r": "口语"},
        ]
    },
    "spot": {
        "s": [
            {"p": "n.", "zh": "地点；场所；处境（in a tight spot）", "r": ""},
            {"p": "n.", "zh": "斑点；污点；痘痘；节目时段", "r": ""},
            {"p": "v.", "zh": "发现；认出；注意到", "r": ""},
            {"p": "v.", "zh": "借给/垫付小钱（spot me ten bucks）", "r": "口语"},
        ]
    },
    "tip": {
        "s": [
            {"p": "n.", "zh": "尖端；梢；顶头", "r": ""},
            {"p": "n.", "zh": "小费", "r": ""},
            {"p": "n.", "zh": "窍门；建议；内幕消息", "r": ""},
            {"p": "v.", "zh": "倾斜；倾倒；给小费；悄悄提醒", "r": ""},
        ]
    },
    "period": {
        "s": [
            {"p": "n.", "zh": "时期；阶段；课时", "r": ""},
            {"p": "n.", "zh": "句号（英式叫 full stop）", "r": "美式"},
            {"p": "n.", "zh": "生理期；月经", "r": "口语"},
            {"p": "adv.", "zh": "到此为止；没有商量余地（句尾强调）", "r": "口语"},
        ]
    },
    "prostitution": {
        "s": [
            {"p": "n.", "zh": "卖淫；性交易", "r": ""},
            {"p": "n.", "zh": "出卖原则；滥用才能/声誉（比喻义）", "r": "书面"},
        ]
    },
    "pavilion": {
        "s": [
            {"p": "n.", "zh": "亭子；凉亭；看台", "r": ""},
            {"p": "n.", "zh": "展馆；临时搭起的活动场馆（如世博馆）", "r": ""},
        ]
    },
    "discipline": {
        "s": [
            {"p": "n.", "zh": "纪律；自制力；严格训练", "r": ""},
            {"p": "n.", "zh": "学科；专业领域", "r": ""},
            {"p": "v.", "zh": "处分；管教；训练（自己）", "r": ""},
        ]
    },
    "trim": {
        "s": [
            {"p": "v.", "zh": "修剪；削减（成本/预算）；装饰（边缘）", "r": ""},
            {"p": "adj.", "zh": "苗条的；整洁利落的", "r": ""},
            {"p": "n.", "zh": "修剪；饰边；（汽车）配置档次", "r": ""},
        ]
    },
    "regime": {
        "s": [
            {"p": "n.", "zh": "政权；统治制度", "r": ""},
            {"p": "n.", "zh": "管理体制；规则体系；作息/饮食方案", "r": ""},
        ]
    },
    "steward": {
        "s": [
            {"p": "n.", "zh": "乘务员；服务员", "r": ""},
            {"p": "n.", "zh": "管家；干事；资源/数据的守护管理者", "r": ""},
            {"p": "v.", "zh": "管理；悉心照管", "r": "正式"},
        ]
    },
    "call in": {
        "s": [
            {"p": "phr.", "zh": "请来；召来（专家/警方/外援）", "r": ""},
            {"p": "phr.", "zh": "请假（call in sick）；打电话报告/连线", "r": "口语"},
        ]
    },
    "pitch": {
        "s": [
            {"p": "v.", "zh": "推销；提案；游说", "r": ""},
            {"p": "v.", "zh": "搭（帐篷）；投球；定音高", "r": ""},
            {"p": "n.", "zh": "音高；球场；推销话术；沥青", "r": ""},
        ]
    },
    "flag": {
        "s": [
            {"p": "n.", "zh": "旗帜；标记", "r": ""},
            {"p": "v.", "zh": "标出；提醒注意（风险/问题）", "r": ""},
            {"p": "v.", "zh": "体力/热情衰退；挥手示意停车", "r": ""},
        ]
    },
    "table": {
        "s": [
            {"p": "n.", "zh": "桌子；表格", "r": ""},
            {"p": "v.", "zh": "搁置、暂缓讨论（美式）", "r": "美式"},
            {"p": "v.", "zh": "提交会议正式讨论（英式）", "r": "英式"},
        ]
    },
    "scale": {
        "s": [
            {"p": "n.", "zh": "规模；比例尺；等级；音阶；鳞片；水垢", "r": ""},
            {"p": "v.", "zh": "扩大规模；攀登；刮鳞", "r": ""},
        ]
    },
    "frame": {
        "s": [
            {"p": "n.", "zh": "框架；镜框；身材；一帧画面", "r": ""},
            {"p": "v.", "zh": "表达方式/定调（frame the issue）；装框", "r": ""},
            {"p": "v.", "zh": "栽赃陷害（sb is framed）", "r": "口语"},
        ]
    },
    "anchor": {
        "s": [
            {"p": "n.", "zh": "锚；支柱；新闻主播", "r": ""},
            {"p": "v.", "zh": "抛锚；固定；主持（节目）", "r": ""},
        ]
    },
    "edge": {
        "s": [
            {"p": "n.", "zh": "边缘；刃；优势（competitive edge）", "r": ""},
            {"p": "v.", "zh": "缓缓移动；略胜一筹", "r": ""},
        ]
    },
    "ghost": {
        "s": [
            {"p": "n.", "zh": "鬼魂；幽灵；一丝痕迹", "r": ""},
            {"p": "v.", "zh": "突然失联、已读不回（人际/职场）", "r": "口语"},
        ]
    },
    "cap": {
        "s": [
            {"p": "n.", "zh": "鸭舌帽；瓶盖；上限", "r": ""},
            {"p": "v.", "zh": "限制上限；收尾", "r": ""},
            {"p": "n.", "zh": "吹牛/假话（no cap = 说真的）", "r": "俚语"},
        ]
    },
    "ghosted": {"l": "ghost"},
    "capping": {"l": "cap"},
    "salty": {
        "s": [
            {"p": "adj.", "zh": "咸的；含盐的", "r": ""},
            {"p": "adj.", "zh": "不爽的；酸溜溜的；恼火的", "r": "俚语"},
        ]
    },
    "tea": {
        "s": [
            {"p": "n.", "zh": "茶；茶点", "r": ""},
            {"p": "n.", "zh": "八卦；内幕消息（spill the tea）", "r": "俚语"},
        ]
    },
    "hit": {
        "s": [
            {"p": "v.", "zh": "击中；到达；想到", "r": ""},
            {"p": "n.", "zh": "热门作品；点击量", "r": ""},
            {"p": "phr.", "zh": "联系某人（hit me up）", "r": "俚语"},
        ]
    },
    "check out": {
        "s": [
            {"p": "phr.", "zh": "退房；结账", "r": ""},
            {"p": "phr.", "zh": "看看；了解；核实", "r": "口语"},
            {"p": "phr.", "zh": "心神抽离；摆烂走神", "r": "口语"},
        ]
    },
    "figure out": {
        "s": [
            {"p": "phr.", "zh": "弄明白；想出办法；算出", "r": "口语"},
        ]
    },
    "push back": {
        "s": [
            {"p": "phr.", "zh": "推迟；延后（时间/日程）", "r": ""},
            {"p": "phr.", "zh": "反对；顶回去；提出异议", "r": "口语"},
        ]
    },
    "reach out": {
        "s": [
            {"p": "phr.", "zh": "主动联系；沟通", "r": "口语"},
            {"p": "phr.", "zh": "伸手；主动提供帮助", "r": ""},
        ]
    },
    "back up": {
        "s": [
            {"p": "phr.", "zh": "备份（数据）；倒车", "r": ""},
            {"p": "phr.", "zh": "支持；印证（观点）", "r": "口语"},
            {"p": "phr.", "zh": "造成堵塞/积压", "r": ""},
        ]
    },
    "break down": {
        "s": [
            {"p": "phr.", "zh": "（机器）出故障；（情绪）崩溃", "r": ""},
            {"p": "phr.", "zh": "拆解；细分成要点解释", "r": "口语"},
            {"p": "phr.", "zh": "分解（化学/生物）", "r": ""},
        ]
    },
    "phase out": {
        "s": [
            {"p": "phr.", "zh": "逐步淘汰；分阶段退出", "r": ""},
        ]
    },
    "short circuiting": {"l": "short-circuit"},
    "short-circuit": {
        "s": [
            {"p": "v.", "zh": "（电路）短路", "r": ""},
            {"p": "v.", "zh": "绕过常规流程；导致计划/系统瘫痪", "r": ""},
        ]
    },
    "bloat": {
        "s": [
            {"p": "v.", "zh": "膨胀；臃肿化（软件/开支）；浮肿", "r": ""},
            {"p": "n.", "zh": "臃肿；冗余（软件/预算）", "r": ""},
        ]
    },
    "chunk": {
        "s": [
            {"p": "n.", "zh": "大块；一大段（时间/数据/内容）", "r": ""},
            {"p": "v.", "zh": "分块处理（学习/数据）", "r": "口语"},
        ]
    },
    "spectrum": {
        "s": [
            {"p": "n.", "zh": "光谱；频谱", "r": ""},
            {"p": "n.", "zh": "范围；连续谱系（从一端到另一端）", "r": ""},
        ]
    },
    "executive": {
        "s": [
            {"p": "n.", "zh": "高管；主管；行政部门", "r": ""},
            {"p": "adj.", "zh": "行政的；决策层的；高端商务的", "r": ""},
        ]
    },
}


def collect_corpus_terms() -> set[str]:
    terms: set[str] = set()
    for art_path in sorted(ARTICLES_DIR.glob("[0-9][0-9]/index.html")):
        soup = BeautifulSoup(art_path.read_text("utf-8"), "html.parser")
        for el in soup.select(".vocab[data-term]"):
            t = re.sub(r"\s+", " ", (el.get("data-term") or "").strip()).lower()
            if t:
                terms.add(t)
    # Include curated targets too
    terms.update(k for k in CURATED)
    return terms


def extract_register(text: str) -> tuple[str, str]:
    reg = ""
    m = re.search(r"[<\[（(](口|俚|俗|书|正|非正式|美|英|网|古)[>\]）)]", text)
    if m:
        reg = TAG_MAP.get(m.group(1), "")
        text = (text[:m.start()] + text[m.end():]).strip()
    return text, reg


def clean_zh(text: str) -> str:
    text = re.sub(r"\[[^\]]*\]", "", text)
    text = re.sub(r"\s+", " ", text).strip(" ;；,，、")
    # Limit excessively long semicolon lists while keeping distinct meanings
    parts = [p.strip() for p in re.split(r"[;；,，]", text) if p.strip()]
    kept = []
    total_len = 0
    for p in parts:
        if p in kept:
            continue
        if len(kept) >= 4 or (kept and total_len + len(p) > 36):
            break
        kept.append(p)
        total_len += len(p)
    return "；".join(kept)


def parse_translation(raw: str) -> list[dict]:
    if not raw:
        return []
    senses = []
    seen = set()
    for line in raw.replace("\\n", "\n").splitlines():
        line = line.strip()
        if not line:
            continue
        pos = ""
        body = line
        m = POS_RE.match(line)
        if m:
            pos = m.group(1)
            body = m.group(2).strip()
        body, reg = extract_register(body)
        zh = clean_zh(body)
        if not zh:
            continue
        # Skip pure archaic/domain spam lines if we already have several senses
        if pos in ("abbr.", "prep.", "conj.", "pron.", "art.", "num.", "int.", "vi.", "vt.", "v.", "n.", "adj.", "adv.", "phr.", ""):
            if pos in ("vi.", "vt."):
                pos = "v."
        key = (pos, zh)
        if key in seen:
            continue
        seen.add(key)
        item = {"p": pos, "zh": zh}
        if reg:
            item["r"] = reg
        senses.append(item)
        if len(senses) >= 5:
            break
    return senses


def parse_lemma(exchange: str, word_lower: str) -> str:
    if not exchange:
        return ""
    for part in exchange.split("/"):
        if part.startswith("0:"):
            lem = part[2:].strip().lower()
            if lem and lem != word_lower:
                return lem
    return ""


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--ecdict", required=True, help="Path to ECDICT ecdict.csv")
    args = parser.parse_args()

    corpus = collect_corpus_terms()
    needed = set(corpus)
    # Also allow base words of hyphenated or inflected terms to be fetched
    for t in list(corpus):
        if " " not in t and "-" not in t:
            for suf in ("s", "es", "ed", "ing"):
                if t.endswith(suf) and len(t) > len(suf) + 2:
                    needed.add(t[:-len(suf)])

    ecdict: dict[str, tuple[str, str]] = {}
    with open(args.ecdict, encoding="utf-8", errors="replace", newline="") as fh:
        reader = csv.DictReader(fh)
        for row in reader:
            w = (row.get("word") or "").strip().lower()
            if w in needed:
                ecdict[w] = (row.get("translation") or "", row.get("exchange") or "")

    # Second pass: fetch any lemma targets not yet in ecdict
    lemmas_to_fetch = set()
    for t in corpus:
        if t in ecdict:
            lem = parse_lemma(ecdict[t][1], t)
            if lem and lem not in ecdict:
                lemmas_to_fetch.add(lem)
    for t, val in CURATED.items():
        if "l" in val and val["l"] not in ecdict:
            lemmas_to_fetch.add(val["l"])
    if lemmas_to_fetch:
        with open(args.ecdict, encoding="utf-8", errors="replace", newline="") as fh:
            reader = csv.DictReader(fh)
            for row in reader:
                w = (row.get("word") or "").strip().lower()
                if w in lemmas_to_fetch:
                    ecdict[w] = (row.get("translation") or "", row.get("exchange") or "")

    lexicon: dict[str, dict] = {}
    for term in sorted(corpus):
        if term in CURATED:
            lexicon[term] = CURATED[term]
            if "l" in CURATED[term]:
                base = CURATED[term]["l"]
                if base not in lexicon and base in ecdict:
                    s = parse_translation(ecdict[base][0])
                    if s:
                        lexicon[base] = {"s": s}
            continue
        if term in ecdict:
            trans, exch = ecdict[term]
            lem = parse_lemma(exch, term)
            senses = parse_translation(trans)
            if lem and lem != term:
                # If lemma itself exists in ecdict, link to it to avoid duplicating definitions
                lem_senses = parse_translation(ecdict[lem][0]) if lem in ecdict else []
                if lem_senses:
                    lexicon[lem] = CURATED.get(lem, {"s": lem_senses})
                    lexicon[term] = {"l": lem}
                    continue
            if senses:
                lexicon[term] = {"s": senses}
                continue
        # Fallback for simple plural / -ed / -ing words matching another corpus lemma
        if " " not in term:
            for suf, repl in (("ies", "y"), ("es", ""), ("s", ""), ("ed", ""), ("ed", "e"), ("ing", ""), ("ing", "e")):
                if term.endswith(suf) and len(term) > len(suf) + 2:
                    cand = term[:-len(suf)] + repl
                    if cand in corpus or cand in ecdict:
                        if cand in ecdict and cand not in lexicon:
                            s = parse_translation(ecdict[cand][0])
                            if s:
                                lexicon[cand] = CURATED.get(cand, {"s": s})
                        if cand in lexicon or cand in CURATED:
                            lexicon[term] = {"l": cand}
                            break

    # Ensure every link target exists in lexicon
    for k, v in list(lexicon.items()):
        if "l" in v and v["l"] not in lexicon and v["l"] in CURATED:
            lexicon[v["l"]] = CURATED[v["l"]]

    payload = json.dumps(lexicon, ensure_ascii=False, separators=(",", ":"))
    OUT_PATH.write_text(payload, "utf-8")
    covered = sum(1 for t in corpus if t in lexicon)
    print(f"wrote {OUT_PATH.relative_to(ROOT)}: {len(lexicon)} keys ({len(payload.encode('utf-8'))} bytes raw), corpus coverage {covered}/{len(corpus)}")


if __name__ == "__main__":
    main()
