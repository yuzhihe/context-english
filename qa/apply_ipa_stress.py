#!/usr/bin/env python3
"""Apply Flash-confirmed IPA stress fixes to article HTML vocab spans.

Reads qa/ipa/stress-pack{1-7}.confirmed.json.
Updates data-pronunciation, data-tooltip, aria-label when the current
pronunciation matches `current` (or term matches and current present).
Does NOT touch backend/content.json (no IPA there).
AmE rule: ː only allowed inside ɜːr.
"""
from __future__ import annotations
import argparse, json, re, sys
from pathlib import Path
from collections import defaultdict

ROOT = Path(__file__).resolve().parents[1]
IPA_DIR = ROOT / 'qa' / 'ipa'

def load_confirmed():
    items = []
    for i in range(1, 8):
        p = IPA_DIR / f'stress-pack{i}.confirmed.json'
        if not p.exists():
            continue
        raw = p.read_text()
        try:
            data = json.loads(raw)
        except json.JSONDecodeError:
            data, _ = json.JSONDecoder().raw_decode(raw.lstrip())
        if isinstance(data, dict) and 'items' in data:
            data = data['items']
        items.extend(data)
    return items

def illegal_length(pron: str) -> bool:
    return 'ː' in pron.replace('ɜːr', '')

def build_map(items, only_arts=None):
    """term.lower() -> list of (current, fixed, arts). Prefer exact current match."""
    by_term = defaultdict(list)
    skipped = 0
    for x in items:
        if x.get('verdict') != 'fix' or not x.get('fixed'):
            skipped += 1
            continue
        fixed = x['fixed']
        if illegal_length(fixed):
            print(f"SKIP illegal ː: {x.get('term')} {fixed}", file=sys.stderr)
            skipped += 1
            continue
        arts = set(str(a).zfill(2) if str(a).isdigit() else str(a) for a in (x.get('arts') or []))
        # packs may not have arts; allow all
        if only_arts is not None and arts and not (arts & set(only_arts)):
            continue
        by_term[x['term']].append({
            'current': x.get('current') or x.get('pron') or '',
            'fixed': fixed,
            'term': x['term'],
            'arts': arts,
            'reason': x.get('reason') or '',
        })
    return by_term, skipped

SPAN_RE = re.compile(r'<span class="vocab"[^>]*>', re.I)

def patch_html(html: str, art_id: str, by_term: dict) -> tuple[str, list]:
    applied = []
    def repl(m):
        tag = m.group(0)
        tm = re.search(r'data-term="([^"]*)"', tag)
        pm = re.search(r'data-pronunciation="([^"]*)"', tag)
        if not tm or not pm:
            return tag
        term, cur = tm.group(1), pm.group(1)
        cands = by_term.get(term) or by_term.get(term.lower()) or []
        # also try case-insensitive key scan
        if not cands:
            for k,v in by_term.items():
                if k.lower() == term.lower():
                    cands = v
                    break
        chosen = None
        for c in cands:
            if c['arts'] and art_id not in c['arts'] and len(c['arts'])>0:
                # if arts listed and this art not in, skip unless empty arts
                pass
            if c['current'] and c['current'] == cur:
                chosen = c
                break
        if not chosen:
            # fallback: unique candidate for this term whose current matches ignoring stress? no — require exact
            return tag
        new = chosen['fixed']
        if new == cur:
            return tag
        dm = re.search(r'data-definition="([^"]*)"', tag)
        definition = dm.group(1) if dm else ''
        tag2 = re.sub(r'data-pronunciation="[^"]*"', f'data-pronunciation="{new}"', tag)
        tag2 = re.sub(r'data-tooltip="[^"]*"', f'data-tooltip="美音 /{new}/　{definition}"', tag2)
        tag2 = re.sub(r'aria-label="[^"]*"', f'aria-label="{term}，美音 {new}：{definition}"', tag2)
        applied.append({'art': art_id, 'term': term, 'old': cur, 'new': new})
        return tag2
    new_html = SPAN_RE.sub(repl, html)
    return new_html, applied

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--arts', nargs='*', help='limit to article ids like 01 02')
    ap.add_argument('--dry-run', action='store_true')
    ap.add_argument('--out', default='qa/ipa/apply-result.json')
    args = ap.parse_args()
    items = load_confirmed()
    only = [a.zfill(2) for a in args.arts] if args.arts else None
    by_term, skipped = build_map(items, only)
    all_applied = []
    arts = only or [f'{i:02d}' for i in range(1, 24)]
    for art in arts:
        path = ROOT / 'articles' / art / 'index.html'
        if not path.exists():
            continue
        html = path.read_text()
        new_html, applied = patch_html(html, art, by_term)
        if applied and not args.dry_run:
            path.write_text(new_html)
        all_applied.extend(applied)
        print(f'art {art}: {len(applied)} spans')
    out = {
        'applied_spans': len(all_applied),
        'skipped_items': skipped,
        'unique_terms_in_map': len(by_term),
        'items': all_applied,
    }
    out_path = ROOT / args.out
    out_path.parent.mkdir(parents=True, exist_ok=True)
    out_path.write_text(json.dumps(out, ensure_ascii=False, indent=2))
    print(f'TOTAL applied spans={len(all_applied)} → {out_path}')

if __name__ == '__main__':
    main()
