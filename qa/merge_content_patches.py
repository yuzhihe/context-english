#!/usr/bin/env python3
"""Merge qa/batch-*/content-patches.json into backend/content.json (in place)."""
import json, sys, glob, copy
from pathlib import Path

ROOT = Path('/workspace/ce-qa')
CONTENT = ROOT / 'backend/content.json'

def load_patches(paths):
    merged = {}
    for p in paths:
        data = json.loads(Path(p).read_text())
        for art, body in data.items():
            merged.setdefault(art, {'parts': {}})
            for part in body.get('parts', []):
                idx = part.get('partIndex', 0)
                slot = merged[art]['parts'].setdefault(idx, {})
                for field in ('paragraphs', 'weaveParagraphs'):
                    if field in part:
                        slot.setdefault(field, {}).update({str(k): v for k, v in part[field].items()})
                if 'terms' in part:
                    slot.setdefault('terms', []).extend(part['terms'])
                if 'studyBlocks' in part:
                    slot.setdefault('studyBlocks', []).extend(part['studyBlocks'])
    return merged

def apply(content, patches):
    for art, body in patches.items():
        if art not in content:
            print('WARN missing art', art); continue
        parts = content[art]['parts']
        for idx, slot in body['parts'].items():
            if idx >= len(parts):
                print('WARN part', art, idx); continue
            part = parts[idx]
            for field in ('paragraphs', 'weaveParagraphs'):
                if field in slot:
                    arr = part[field]
                    for k, v in slot[field].items():
                        i = int(k)
                        if 0 <= i < len(arr):
                            arr[i] = v
                        else:
                            print('WARN idx', art, field, i)
            for t in slot.get('terms', []):
                op = t.get('op', 'upsert')
                name = t.get('oldTerm') or t.get('term')
                found = None
                for x in part.get('terms', []):
                    if x.get('term') == name:
                        found = x; break
                if found is None:
                    if op == 'upsert':
                        part.setdefault('terms', []).append({k: t[k] for k in ('term', 'definition') if k in t})
                    continue
                if 'term' in t:
                    found['term'] = t['term']
                if 'definition' in t:
                    found['definition'] = t['definition']
            # studyBlocks: best-effort replace by matchHint substring in any string field
            for sb in slot.get('studyBlocks', []):
                hint = sb.get('matchHint', '')
                repl = sb.get('replaceFields', {})
                for block in part.get('studyBlocks', []):
                    blob = json.dumps(block, ensure_ascii=False)
                    if hint and hint in blob:
                        block.update(repl)
    return content

def main():
    paths = sys.argv[1:] or sorted(glob.glob(str(ROOT / 'qa/batch-*/content-patches.json'))) + \
            sorted(glob.glob(str(ROOT / 'qa/*/content-patches.json')))
    paths = [p for p in paths if Path(p).exists()]
    if not paths:
        print('No patch files'); return 1
    print('patches:', paths)
    patches = load_patches(paths)
    content = json.loads(CONTENT.read_text())
    before = json.dumps(content, ensure_ascii=False, sort_keys=True)
    apply(content, patches)
    after = json.dumps(content, ensure_ascii=False, sort_keys=True)
    if before == after:
        print('No changes applied')
    else:
        CONTENT.write_text(json.dumps(content, ensure_ascii=False, indent=2) + '\n')
        print('Wrote', CONTENT)
    print('articles touched:', sorted(patches.keys()))
    return 0

if __name__ == '__main__':
    raise SystemExit(main())
