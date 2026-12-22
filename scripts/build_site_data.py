#!/usr/bin/env python3
"""Generate static JSON indices for Context English:
- vocabulary/index.json  (replaces 25 full-HTML fetches & DOMParser calls)
- vocabulary/notes.json  (powers cross-act Language Notes / 搭配与用法 search)

Idempotent: safe to run after any article update.
"""
from __future__ import annotations

import json
import pathlib
import re
from bs4 import BeautifulSoup

ROOT = pathlib.Path(__file__).resolve().parent.parent
ARTICLES_DIR = ROOT / "articles"
VOCAB_DIR = ROOT / "vocabulary"


def norm(text: str) -> str:
    return re.sub(r"\s+", " ", (text or "").strip()).lower()


def extract_sentence(para_el, word_el, term: str) -> str:
    full = para_el.get_text()
    # Find char offset of word_el inside para_el
    offset = -1
    if word_el is not None:
        pos = 0
        for desc in para_el.descendants:
            if desc is word_el:
                offset = pos
                break
            if isinstance(desc, str) and desc.parent is not word_el and word_el not in desc.parents:
                pos += len(desc)
    if offset < 0:
        offset = full.lower().find(term.lower()) if term else 0
        if offset < 0:
            offset = 0

    start = offset
    while start > 0:
        ch = full[start - 1]
        if ch in "。！？\n":
            break
        if ch in ".!?" and (start == len(full) or full[start].isspace()):
            break
        start -= 1
    while start < offset and full[start] in "”’」』\"' \t":
        start += 1

    end = offset + len(term or "")
    while end < len(full):
        ch = full[end]
        if ch in "。！？\n":
            end += 1
            while end < len(full) and full[end] in "”’」』\"'":
                end += 1
            break
        if ch in ".!?" and (end + 1 == len(full) or full[end + 1].isspace() or full[end + 1] in "”’」』\"'"):
            end += 1
            while end < len(full) and full[end] in "”’」』\"'":
                end += 1
            break
        end += 1
    return re.sub(r"\s+", " ", full[start:end].strip())[:1200]


def parse_note_item(li_el) -> dict:
    raw_text = re.sub(r"\s+", " ", li_el.get_text(" ", strip=True))
    strong = li_el.find("strong")
    expr = re.sub(r"\s+", " ", strong.get_text(" ", strip=True)) if strong else ""
    rest = raw_text
    if expr and rest.startswith(expr):
        rest = rest[len(expr):].strip()
    # Clean leading separator
    rest = re.sub(r"^[:：]\s*", "", rest)
    return {
        "e": expr,
        "t": rest,
        "g": "guidance" in (li_el.get("class") or []),
    }


def write_if_changed(path: pathlib.Path, data: object) -> None:
    payload = json.dumps(data, ensure_ascii=False, separators=(",", ":"))
    if not path.exists() or path.read_text("utf-8") != payload:
        path.write_text(payload, "utf-8")
        print(f"wrote {path.relative_to(ROOT)} ({len(payload.encode('utf-8'))} bytes)")
    else:
        print(f"unchanged {path.relative_to(ROOT)}")


def main() -> None:
    article_files = sorted(ARTICLES_DIR.glob("[0-9][0-9]/index.html"))
    vocab_articles = {}
    notes_list = []
    sentences_table: dict[str, int] = {}
    sentences: list[str] = []

    def sid(text: str) -> int:
        if text not in sentences_table:
            sentences_table[text] = len(sentences)
            sentences.append(text)
        return sentences_table[text]

    total_entries = 0
    total_senses = 0
    for art_path in article_files:
        num = art_path.parent.name
        soup = BeautifulSoup(art_path.read_text("utf-8"), "html.parser")
        article_el = soup.select_one(".article[data-article]")
        if not article_el:
            continue
        act_title = (soup.select_one(".article-hero h1") or {}).get("aria-label") or ""
        cn_title_el = soup.select_one(".article-cn-title")
        cn_title = cn_title_el.get_text(strip=True) if cn_title_el else ""

        seen: dict[str, dict[str, dict]] = {}
        groups = []
        for section in article_el.select(".part-section"):
            part_id = section.get("id") or ""
            heading = section.find("h2")
            part_title = (heading.get("aria-label") if heading else "") or (heading.get_text(strip=True) if heading else "")
            entries_map: dict[str, dict] = {}
            words = section.select('h2 .vocab, [data-panel="weave"] .vocab, [data-panel="english"] .vocab')
            for word in words:
                term = (word.get("data-term") or "").strip()
                definition = (word.get("data-definition") or "").strip()
                if not term or not definition:
                    continue
                pron = word.get("data-pronunciation") or ""
                label = word.get("data-pronunciation-label") or ""
                audio = word.get("data-audio") or ""
                tkey = norm(term)
                skey = norm(definition)
                panel = word.find_parent(attrs={"data-panel": True})
                panel_name = panel.get("data-panel") if panel else ("english" if word.find_parent("h2") else "weave")
                para = word.find_parent("p", attrs={"data-paragraph": True})
                para_idx = int(para.get("data-paragraph")) if para else -1
                occ = 0
                if para:
                    same = [
                        w for w in para.select(".vocab")
                        if norm(w.get("data-term") or "") == tkey
                    ]
                    for i, w in enumerate(same):
                        if w is word:
                            occ = i
                            break
                sent_text = ""
                if para:
                    sent_text = extract_sentence(para, word, term)
                elif heading and word.find_parent("h2"):
                    sent_text = re.sub(r"\s+", " ", heading.get_text(" ", strip=True))
                sent_idx = sid(sent_text) if sent_text else -1
                is_eng = (panel_name == "english") or bool(word.find_parent("h2"))

                senses_for_term = seen.setdefault(tkey, {})
                if skey in senses_for_term:
                    existing = senses_for_term[skey]
                    existing["p"] = existing["p"] or pron
                    existing["l"] = existing["l"] or label
                    existing["a"] = existing["a"] or audio
                    if not existing["_eng"] and is_eng and existing["_part"] == part_id:
                        existing["pt"] = part_id
                        existing["pi"] = para_idx
                        existing["o"] = occ
                        existing["m"] = panel_name
                        existing["s"] = sent_idx
                        existing["_eng"] = True
                    continue

                sense_obj = {
                    "d": definition,
                    "p": pron,
                    "l": label,
                    "a": audio,
                    "pt": part_id,
                    "pi": para_idx,
                    "o": occ,
                    "m": panel_name,
                    "s": sent_idx,
                    "_eng": is_eng,
                    "_part": part_id,
                }
                senses_for_term[skey] = sense_obj
                if tkey not in entries_map:
                    entries_map[tkey] = {"t": term, "v": []}
                entries_map[tkey]["v"].append(sense_obj)

            if entries_map:
                clean_entries = []
                for e in entries_map.values():
                    total_entries += 1
                    total_senses += len(e["v"])
                    clean_entries.append(e)
                groups.append({"id": part_id, "title": part_title, "e": clean_entries})

            # Extract Language Notes (搭配与用法)
            band = section.select_one(".usage-band .collocations")
            if band:
                items = []
                for li in band.find_all("li", recursive=False):
                    parsed = parse_note_item(li)
                    if parsed["g"] and items:
                        # Attach guidance line to preceding phrase item
                        items[-1]["g"] = (items[-1].get("g", "") + " " + parsed["t"]).strip()
                    else:
                        items.append({"e": parsed["e"], "t": parsed["t"]})
                if items:
                    notes_list.append({
                        "a": num,
                        "at": act_title,
                        "cn": cn_title,
                        "pt": part_id,
                        "ptt": part_title,
                        "items": items,
                    })

        for g in groups:
            for e in g["e"]:
                for s in e["v"]:
                    s.pop("_eng", None)
                    s.pop("_part", None)
        vocab_articles[num] = groups

    VOCAB_DIR.mkdir(exist_ok=True)
    write_if_changed(VOCAB_DIR / "index.json", {"s": sentences, "a": vocab_articles})
    write_if_changed(VOCAB_DIR / "notes.json", {"n": notes_list})
    print(f"parsed {len(vocab_articles)} acts, {total_entries} entries, {total_senses} senses, {len(sentences)} unique sentences, {len(notes_list)} note groups")


if __name__ == "__main__":
    main()
