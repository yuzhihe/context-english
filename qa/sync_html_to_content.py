#!/usr/bin/env python3
"""Sync shared fields from article HTML into backend/content.json.

HTML is source of truth after QA. Updates:
  - parts[i].paragraphs[j]  (english text, tags stripped)
  - parts[i].weaveParagraphs[j] (chinese weave with English terms as plain text? or keep as in JSON style)
  - parts[i].terms[] term+definition (from first vocab span per term)

Does NOT touch IPA (JSON has no IPA). Dry-run by default; --write to apply.
"""
from __future__ import annotations
import argparse, json, re, sys
from pathlib import Path

ROOT = Path('/workspace/ce-qa')
CONTENT = ROOT / 'backend/content.json'

SPAN_RE = re.compile(
    r'<span class="vocab"[^>]*data-term="([^"]*)"[^>]*data-definition="([^"]*)"[^>]*>.*?</span>',
    re.S,
)
# order of attrs may vary — more robust:
ATTR_TERM = re.compile(r'data-term="([^"]*)"')
ATTR_DEF = re.compile(r'data-definition="([^"]*)"')
VOCAB_SPAN = re.compile(r'<span class="vocab"[^>]*>.*?</span>', re.S)

def strip_tags(html: str) -> str:
    t = VOCAB_SPAN.sub(lambda m: re.sub(r'<[^>]+>', '', m.group(0)), html)
    t = re.sub(r'<[^>]+>', '', t)
    t = (t.replace('&quot;', '"').replace('&#039;', "'").replace('&amp;', '&')
           .replace('&lt;', '<').replace('&gt;', '>').replace('&nbsp;', ' '))
    return re.sub(r'\s+', ' ', t).strip()

def extract_part_blocks(html: str):
    # return list of part html chunks
    return re.split(r'<section class="part-section"', html)[1:]

def paras_from(block: str, panel: str):
    """panel: weave-story | original-story"""
    if panel == 'weave-story':
        m = re.search(r'<div class="mode-panel weave-story"[^>]*>(.*?)</div>\s*<div class="mode-panel original-story"', block, re.S)
    else:
        m = re.search(r'<div class="mode-panel original-story"[^>]*>(.*?)</div>\s*<div class="mode-panel recall-story"', block, re.S)
    if not m:
        return {}
    out = {}
    for idx, body in re.findall(r'<p[^>]*data-paragraph="(\d+)"[^>]*>(.*?)</p>', m.group(1), re.S):
        # skip translation paras under english panel
        if 'class="translation"' in body or 'class="translation"' in (re.search(r'^[^>]*>', '<p '+body) or type('',(),{'group':lambda s:''})).group(0):
            pass
        out[int(idx)] = strip_tags(body)
    # filter translation: paragraphs with class=translation are separate <p>
    # re-do more carefully
    out = {}
    for full in re.finditer(r'<p([^>]*)>(.*?)</p>', m.group(1), re.S):
        attrs, body = full.group(1), full.group(2)
        if 'translation' in attrs:
            continue
        mm = re.search(r'data-paragraph="(\d+)"', attrs)
        if not mm:
            continue
        out[int(mm.group(1))] = strip_tags(body)
    return out

def terms_from(block: str):
    terms = []
    seen = set()
    for m in VOCAB_SPAN.finditer(block):
        span = m.group(0)
        tm = ATTR_TERM.search(span)
        dm = ATTR_DEF.search(span)
        if not tm:
            continue
        term = tm.group(1)
        key = term.lower()
        if key in seen:
            continue
        seen.add(key)
        terms.append({'term': term, 'definition': dm.group(1) if dm else ''})
    return terms

def extract_article(art: str):
    html = (ROOT / f'articles/{art}/index.html').read_text(encoding='utf-8')
    parts = []
    for i, block in enumerate(extract_part_blocks(html)):
        parts.append({
            'paragraphs': paras_from(block, 'original-story'),
            'weaveParagraphs': paras_from(block, 'weave-story'),
            'terms': terms_from(block),
        })
    return parts

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--arts', nargs='*', help='article ids like 01 10')
    ap.add_argument('--write', action='store_true')
    ap.add_argument('--out', default='qa/sync-diff.json')
    args = ap.parse_args()
    content = json.loads(CONTENT.read_text(encoding='utf-8'))
    arts = args.arts or sorted(content.keys(), key=lambda x: int(x))
    diff = {'arts': {}, 'paragraph_changes': 0, 'weave_changes': 0, 'term_changes': 0, 'term_adds': 0}
    for art in arts:
        if art not in content:
            continue
        extracted = extract_article(art)
        art_diff = {'parts': []}
        cparts = content[art]['parts']
        for i, ex in enumerate(extracted):
            if i >= len(cparts):
                art_diff['parts'].append({'partIndex': i, 'status': 'extra_in_html'})
                continue
            cp = cparts[i]
            pd = {'partIndex': i, 'paragraphs': {}, 'weaveParagraphs': {}, 'terms': []}
            # paragraphs
            for j, text in ex['paragraphs'].items():
                if j < len(cp.get('paragraphs', [])):
                    old = cp['paragraphs'][j]
                    if old != text:
                        pd['paragraphs'][str(j)] = {'old': old, 'new': text}
                        if args.write:
                            cp['paragraphs'][j] = text
                        diff['paragraph_changes'] += 1
            for j, text in ex['weaveParagraphs'].items():
                arr = cp.get('weaveParagraphs') or cp.get('weave') or []
                # ensure field name
                if 'weaveParagraphs' not in cp and 'weave' in cp:
                    field = 'weave'
                    arr = cp['weave']
                else:
                    field = 'weaveParagraphs'
                    arr = cp.setdefault('weaveParagraphs', arr if arr else [])
                if j < len(arr):
                    old = arr[j]
                    if old != text:
                        pd['weaveParagraphs'][str(j)] = {'old': old[:200], 'new': text[:200]}
                        if args.write:
                            arr[j] = text
                        diff['weave_changes'] += 1
            # terms: match by lower-case; update definition; add missing
            existing = {(t['term'].lower()): t for t in cp.get('terms', [])}
            for t in ex['terms']:
                key = t['term'].lower()
                if key in existing:
                    if existing[key].get('definition') != t['definition'] or existing[key].get('term') != t['term']:
                        pd['terms'].append({'op': 'update', 'from': dict(existing[key]), 'to': t})
                        if args.write:
                            existing[key]['term'] = t['term']
                            existing[key]['definition'] = t['definition']
                        diff['term_changes'] += 1
                else:
                    pd['terms'].append({'op': 'add', 'to': t})
                    if args.write:
                        cp.setdefault('terms', []).append(t)
                    diff['term_adds'] += 1
            if pd['paragraphs'] or pd['weaveParagraphs'] or pd['terms']:
                art_diff['parts'].append(pd)
        if art_diff['parts']:
            diff['arts'][art] = art_diff
    Path(args.out).write_text(json.dumps(diff, ensure_ascii=False, indent=2), encoding='utf-8')
    print(json.dumps({k: diff[k] for k in ('paragraph_changes','weave_changes','term_changes','term_adds')}, indent=2))
    print('arts with diff', len(diff['arts']), '→', args.out)
    if args.write:
        CONTENT.write_text(json.dumps(content, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
        print('WROTE', CONTENT)
    return 0

if __name__ == '__main__':
    sys.exit(main())
