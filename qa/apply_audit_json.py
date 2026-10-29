#!/usr/bin/env python3
"""Apply Flash JSON audit issues to article HTML + append content-patches."""
import re, json, sys, html
from pathlib import Path
ROOT=Path('/workspace/ce-qa')

def load_issues(path):
    text=Path(path).read_text(encoding='utf-8')
    # strip [agy exited...] and fences
    text=re.sub(r'\[agy exited[^\]]*\]','',text)
    text=text.strip()
    if text.startswith('```'):
        text=re.sub(r'^```(?:json)?\s*','',text)
        text=re.sub(r'\s*```$','',text)
    # find JSON array
    m=re.search(r'\[[\s\S]*\]', text)
    if not m:
        raise SystemExit(f'no JSON array in {path}')
    return json.loads(m.group(0))

def esc(s):
    return html.escape(s, quote=True)

def apply_vocab_attr(html_text, term, attr, new_val):
    """Replace data-{attr} on vocab spans matching data-term."""
    pattern=rf'(<span class="vocab"[^>]*data-term="{re.escape(term)}"[^>]*data-{attr}=")([^"]*)(")'
    # also attr before term
    pattern2=rf'(<span class="vocab"[^>]*data-{attr}=")([^"]*)("[^>]*data-term="{re.escape(term)}")'
    n=0
    def repl(m):
        nonlocal n; n+=1
        return m.group(1)+esc(new_val)+m.group(3)
    html_text, c1 = re.subn(pattern, repl, html_text)
    if c1==0:
        html_text, c2 = re.subn(pattern2, repl, html_text)
        n=c2
    else:
        n=c1
    # aria-label / pronunciation-label sync for definition/pronunciation
    return html_text, n

def apply_body_replace(html_text, original, final):
    if not original or original==final: return html_text, 0
    # prefer replacing inside english/translation paragraphs
    count=html_text.count(original)
    if count==0:
        # try with vocab markers stripped comparison - skip
        return html_text, 0
    return html_text.replace(original, final), count

def main():
    if len(sys.argv)<3:
        print('usage: apply_audit_json.py AUDIT.raw.txt ART [patch_out.json]')
        sys.exit(2)
    issues=load_issues(sys.argv[1])
    art=sys.argv[2]
    patch_out=Path(sys.argv[3]) if len(sys.argv)>3 else ROOT/'qa'/f'content-patches-{art}.json'
    html_path=ROOT/'articles'/art/'index.html'
    html_text=html_path.read_text(encoding='utf-8')
    applied=[]; deferred=[]; skipped=[]
    patches=[]
    for iss in issues:
        v=iss.get('verdict','')
        if v=='驳回' or iss.get('defer_to_ipa_pass'):
            deferred.append(iss); continue
        if v not in ('确认','调整'):
            skipped.append(iss); continue
        loc=iss.get('location') or ''
        orig=iss.get('original') or ''
        fix=iss.get('final_fix') or ''
        dim=iss.get('dimension') or ''
        if not fix or fix==orig:
            skipped.append(iss); continue
        # vocab definition/pronunciation
        if 'data-definition' in loc or dim in ('词义','中文释义','definition') or 'definition' in loc.lower():
            # try extract term from location or original
            term=iss.get('term')
            if not term:
                m=re.search(r'term[=:]?\s*[「\"\']?([^」\"\'\s]+)', loc)
                term=m.group(1) if m else None
            if not term and orig:
                # if original looks like a short def
                term=None
            if term:
                html_text, n = apply_vocab_attr(html_text, term, 'definition', fix)
                if n:
                    applied.append({**iss,'applied_as':'definition','n':n})
                    patches.append({'article':art,'term':term,'field':'definition','from':orig,'to':fix,'id':iss.get('id')})
                    continue
        if 'pronunciation' in loc.lower() or dim in ('音标','IPA','pronunciation'):
            term=iss.get('term')
            if term:
                html_text, n = apply_vocab_attr(html_text, term, 'pronunciation', fix)
                if n:
                    applied.append({**iss,'applied_as':'pronunciation','n':n})
                    patches.append({'article':art,'term':term,'field':'pronunciation','from':orig,'to':fix,'id':iss.get('id')})
                    continue
        # body text replace
        html_text, n = apply_body_replace(html_text, orig, fix)
        if n:
            applied.append({**iss,'applied_as':'body','n':n})
            patches.append({'article':art,'field':'body','from':orig,'to':fix,'id':iss.get('id')})
        else:
            skipped.append({**iss,'skip_reason':'no_match'})
    html_path.write_text(html_text, encoding='utf-8')
    patch_out.write_text(json.dumps({'article':art,'patches':patches,'applied':len(applied),'deferred':len(deferred),'skipped':len(skipped)},ensure_ascii=False,indent=2),encoding='utf-8')
    # also dump details
    Path(str(patch_out).replace('.json','-detail.json')).write_text(json.dumps({'applied':applied,'deferred':deferred,'skipped':skipped},ensure_ascii=False,indent=2),encoding='utf-8')
    print(json.dumps({'art':art,'applied':len(applied),'deferred':len(deferred),'skipped':len(skipped),'patch_file':str(patch_out)},ensure_ascii=False))

if __name__=='__main__':
    main()
