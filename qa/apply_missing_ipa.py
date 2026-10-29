#!/usr/bin/env python3
"""Add missing data-pronunciation (+ tooltip/aria sync) for curated terms. AmE; ː only in ɜːr."""
import re, json, sys
from pathlib import Path

ROOT = Path('/workspace/ce-qa')

# Curated AmE IPA (no length mark except ɜːr). Multiword: spaces ok.
IPA = {
    'bestie': 'ˈbɛsti',
    'besties': 'ˈbɛstiz',
    'sparge water': 'spɑrdʒ ˈwɔtər',
    'reframe': 'riˈfreɪm',
    'Reunit': 'ˌrijuˈnaɪt',  # likely typo for Reunite; IPA as reunite for now
    'compaction': 'kəmˈpækʃən',
    'unreactive': 'ˌʌnriˈæktɪv',
    'creatine': 'ˈkriətin',
    'impulsivity': 'ɪmˌpʌlˈsɪvəti',
    'stupefyingly': 'ˈstupəˌfaɪɪŋli',
    'extroversion and introversion': 'ˌɛkstrəˈvɜːrʒən ənd ˌɪntrəˈvɜːrʒən',
    'repurpose': 'riˈpɜːrpəs',
    'turd': 'tɜːrd',
    'dedupe': 'diˈdup',
    'canonicalize': 'kəˈnɑnɪkəˌlaɪz',
    'reformulation': 'riˌfɔrmjəˈleɪʃən',
    'TBH': 'ˌtiːbiˈeɪtʃ',
    'pathetical': 'pəˈθɛtɪkəl',
    'omniscience': 'ɑmˈnɪʃəns',
    'prepend': 'priˈpɛnd',
    'tabular': 'ˈtæbjələr',
    'data munging': 'ˈdeɪtə ˈmʌndʒɪŋ',
    'delimiter': 'dɪˈlɪmɪtər',
    'excrescent': 'ɪkˈskrɛsənt',
    'anomalistic': 'əˌnɑməˈlɪstɪk',
    'eidetic': 'aɪˈdɛtɪk',
    'autoencoders': 'ˈɔtoʊɛnˌkoʊdərz',
    'iterate': 'ˈɪtəˌreɪt',
    'atomicity': 'ˌætəˈmɪsəti',
    'delimit': 'dɪˈlɪmɪt',
    'ROIC': 'ˈroʊɪk',
    'disruptor': 'dɪsˈrʌptər',
    'prescriptive': 'prɪˈskrɪptɪv',
    'MAU': 'ˌɛmˌeɪˈju',
    'NSFW': 'ˌɛnˌɛsˌɛfˈdʌbəlju',
    'retweet': 'riˈtwit',
    'kart': 'kɑrt',
    'easy peasy': 'ˈizi ˈpizi',
    'reach out to sb': 'ritʃ aʊt tu ˈsʌmbədi',
    'Cypherpunks': 'ˈsaɪfərˌpʌŋks',
    'Reserve a room of hotel': 'rɪˈzɜːrv ə rum əv hoʊˈtɛl',
    'SVP': 'ˌɛsˌviˈpi',
    'discernable': 'dɪˈsɜːrnəbəl',
    'womenfolk': 'ˈwɪmənˌfoʊk',
    'compliment': 'ˈkɑmpləmənt',
    'tannery': 'ˈtænəri',
    'Axure': 'ˈækʃər',
    'lobotomize': 'ləˈbɑtəˌmaɪz',
    'ellipsis': 'ɪˈlɪpsɪs',
    'doomer': 'ˈdumər',
    'verdure': 'ˈvɜːrdʒər',
    'sparge': 'spɑrdʒ',
    'ARPU': 'ˈɑrpu',
}

def patch_span(tag: str, term: str, pron: str) -> str:
    # extract definition
    dm = re.search(r'data-definition="([^"]*)"', tag)
    definition = dm.group(1) if dm else ''
    # visible term for aria - use data-term
    tooltip = f'美音 /{pron}/　{definition}'
    aria = f'{term}，美音 {pron}：{definition}'
    # remove existing empty-ish tooltip-only patterns and insert/replace attrs
    t = tag
    if 'data-pronunciation=' in t:
        t = re.sub(r'data-pronunciation="[^"]*"', f'data-pronunciation="{pron}"', t)
    else:
        # insert after data-definition
        t = re.sub(r'(data-definition="[^"]*")', rf'\1 data-pronunciation="{pron}" data-pronunciation-label="美音"', t)
    if 'data-pronunciation-label=' not in t:
        t = re.sub(r'(data-pronunciation="[^"]*")', r'\1 data-pronunciation-label="美音"', t)
    else:
        t = re.sub(r'data-pronunciation-label="[^"]*"', 'data-pronunciation-label="美音"', t)
    if 'data-tooltip=' in t:
        t = re.sub(r'data-tooltip="[^"]*"', f'data-tooltip="{tooltip}"', t)
    else:
        t = re.sub(r'(data-definition="[^"]*")', rf'\1 data-tooltip="{tooltip}"', t)
    if 'aria-label=' in t:
        t = re.sub(r'aria-label="[^"]*"', f'aria-label="{aria}"', t)
    else:
        t = t[:-1] + f' aria-label="{aria}">' if t.endswith('>') else t
    return t

def process(art: str):
    path = ROOT / 'articles' / art / 'index.html'
    text = path.read_text(encoding='utf-8')
    applied = []
    def repl(m):
        tag = m.group(0)
        if 'data-pronunciation=' in tag:
            return tag
        tm = re.search(r'data-term="([^"]*)"', tag)
        if not tm:
            return tag
        term = tm.group(1)
        # case-sensitive first, then try IPA keys
        pron = IPA.get(term) or IPA.get(term.lower())
        if not pron:
            return tag
        new = patch_span(tag, term, pron)
        applied.append(term)
        return new
    new_text = re.sub(r'<span class="vocab"[^>]*>', repl, text)
    if new_text != text:
        path.write_text(new_text, encoding='utf-8')
    return applied

def main():
    arts = sys.argv[1:] or [f'{i:02d}' for i in range(1, 24)]
    # skip if listed via --skip
    skip = set()
    if '--skip' in arts:
        i = arts.index('--skip')
        skip = set(arts[i+1:])
        arts = arts[:i]
    report = {}
    for a in arts:
        if a in skip: continue
        if not (ROOT / 'articles' / a / 'index.html').exists():
            continue
        app = process(a)
        if app:
            report[a] = app
            print(f'{a}: added IPA for {len(app)} spans: {sorted(set(app))}')
        else:
            print(f'{a}: no missing curated IPA')
    out = ROOT / 'qa/ipa/missing-ipa-applied.json'
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding='utf-8')
    print('wrote', out)

if __name__ == '__main__':
    main()
