#!/usr/bin/env python3
"""Execute QA modifications for Context English Batch-D (Articles 11, 14, 15, 16)
and output issues.json, issues.md, content-patches.json, fix-result.json, fix-result.md
to qa/batch-D/.
"""
import json, re
from pathlib import Path

ROOT = Path('/workspace/ce-qa')
OUT_DIR = ROOT / 'qa/batch-D'
OUT_DIR.mkdir(parents=True, exist_ok=True)

# -------------------------------------------------------------
# 1. Modifications definitions
# -------------------------------------------------------------

def process_art11():
    p = ROOT / 'articles/11/index.html'
    text = p.read_text(encoding='utf-8')
    
    # 1. Aggregators phoneme U+0261 (ɡ -> g) and capitalization
    # Span 1 & 2
    old_agg = '<span class="vocab" role="button" tabindex="0" data-term="Aggregators" data-definition="聚合服务商" data-pronunciation="ˈæɡrəˌɡeɪtərz" data-pronunciation-label="美音" data-tooltip="美音 /ˈæɡrəˌɡeɪtərz/　聚合服务商" data-audio="0da1c1a7ecba0e58.mp3" aria-label="Aggregators，美音 ˈæɡrəˌɡeɪtərz：聚合服务商">Aggregators</span>'
    new_agg = '<span class="vocab" role="button" tabindex="0" data-term="aggregators" data-definition="聚合服务商" data-pronunciation="ˈægrəˌgeɪtərz" data-pronunciation-label="美音" data-tooltip="美音 /ˈægrəˌgeɪtərz/　聚合服务商" data-audio="0da1c1a7ecba0e58.mp3" aria-label="aggregators，美音 ˈægrəˌgeɪtərz：聚合服务商">aggregators</span>'
    assert text.count(old_agg) == 2, f"Aggregators count mismatch: {text.count(old_agg)}"
    text = text.replace(old_agg, new_agg)
    
    # Text surrounding Aggregators in Weave & English
    # English: External aggregators also sent a vast array of formats. (agg span visible text is now aggregators)
    # Weave: 外部 aggregators 也会发送 (weave text is now aggregators)
    
    # 2. data munging label
    old_dm = '<span class="vocab" role="button" tabindex="0" data-term="data munging" data-definition="数据转换清理" data-pronunciation="ˈdeɪtə ˈmʌndʒɪŋ" data-pronunciation-label="美音" data-tooltip="美音 /ˈdeɪtə ˈmʌndʒɪŋ/　数据转换清理" data-audio="8fcda7c8aa452313.mp3" aria-label="data munging，美音 ˈdeɪtə ˈmʌndʒɪŋ：数据转换清理">data munging</span>'
    new_dm = '<span class="vocab" role="button" tabindex="0" data-term="data munging" data-definition="数据转换清理" data-pronunciation="ˈdeɪtə ˈmʌndʒɪŋ" data-pronunciation-label="美式逐词读音" data-tooltip="美式逐词读音 /ˈdeɪtə ˈmʌndʒɪŋ/　数据转换清理" data-audio="8fcda7c8aa452313.mp3" aria-label="data munging，美式逐词读音 ˈdeɪtə ˈmʌndʒɪŋ：数据转换清理">data munging</span>'
    assert text.count(old_dm) == 2, f"data munging count mismatch: {text.count(old_dm)}"
    text = text.replace(old_dm, new_dm)
    
    # 3. querying mechanisms label
    old_qm = '<span class="vocab" role="button" tabindex="0" data-term="querying mechanisms" data-definition="查询机制" data-pronunciation="ˈkwɪriɪŋ ˈmɛkəˌnɪzəmz" data-pronunciation-label="美音" data-tooltip="美音 /ˈkwɪriɪŋ ˈmɛkəˌnɪzəmz/　查询机制" data-audio="30a5ab1da1a662d4.mp3" aria-label="querying mechanisms，美音 ˈkwɪriɪŋ ˈmɛkəˌnɪzəmz：查询机制">querying mechanisms</span>'
    new_qm = '<span class="vocab" role="button" tabindex="0" data-term="querying mechanisms" data-definition="查询机制" data-pronunciation="ˈkwɪriɪŋ ˈmɛkəˌnɪzəmz" data-pronunciation-label="美式逐词读音" data-tooltip="美式逐词读音 /ˈkwɪriɪŋ ˈmɛkəˌnɪzəmz/　查询机制" data-audio="30a5ab1da1a662d4.mp3" aria-label="querying mechanisms，美式逐词读音 ˈkwɪriɪŋ ˈmɛkəˌnɪzəmz：查询机制">querying mechanisms</span>'
    assert text.count(old_qm) == 2, f"querying mechanisms count mismatch: {text.count(old_qm)}"
    text = text.replace(old_qm, new_qm)
    
    # 4. Data Subset capitalization
    old_ds = '<span class="vocab" role="button" tabindex="0" data-term="Data Subset" data-definition="数据子集" data-tooltip="美式逐词读音 /ˈdeɪtə ˈsʌˌbset/　数据子集" data-pronunciation="ˈdeɪtə ˈsʌˌbset" data-pronunciation-label="美式逐词读音" data-audio="015e7b6fe65c01dd.mp3" aria-label="Data Subset，美式逐词读音 ˈdeɪtə ˈsʌˌbset：数据子集">Data Subset</span>'
    new_ds = '<span class="vocab" role="button" tabindex="0" data-term="data subset" data-definition="数据子集" data-tooltip="美式逐词读音 /ˈdeɪtə ˈsʌˌbset/　数据子集" data-pronunciation="ˈdeɪtə ˈsʌˌbset" data-pronunciation-label="美式逐词读音" data-audio="015e7b6fe65c01dd.mp3" aria-label="data subset，美式逐词读音 ˈdeɪtə ˈsʌˌbset：数据子集">data subset</span>'
    assert text.count(old_ds) == 2, f"Data Subset count mismatch: {text.count(old_ds)}"
    text = text.replace(old_ds, new_ds)
    
    # 5. Data Mindset capitalization
    old_dmind = '<span class="vocab" role="button" tabindex="0" data-term="Data Mindset" data-definition="数据思维" data-tooltip="美式逐词读音 /ˈdeɪtə ˈmaɪˌndset/　数据思维" data-pronunciation="ˈdeɪtə ˈmaɪˌndset" data-pronunciation-label="美式逐词读音" data-audio="efeb6b865b9da2c2.mp3" aria-label="Data Mindset，美式逐词读音 ˈdeɪtə ˈmaɪˌndset：数据思维">Data Mindset</span>'
    new_dmind = '<span class="vocab" role="button" tabindex="0" data-term="data mindset" data-definition="数据思维" data-tooltip="美式逐词读音 /ˈdeɪtə ˈmaɪˌndset/　数据思维" data-pronunciation="ˈdeɪtə ˈmaɪˌndset" data-pronunciation-label="美式逐词读音" data-audio="efeb6b865b9da2c2.mp3" aria-label="data mindset，美式逐词读音 ˈdeɪtə ˈmaɪˌndset：数据思维">data mindset</span>'
    assert text.count(old_dmind) == 2, f"Data Mindset count mismatch: {text.count(old_dmind)}"
    text = text.replace(old_dmind, new_dmind)
    
    # 6. Raw data capitalization
    old_rd = '<span class="vocab" role="button" tabindex="0" data-term="Raw data" data-definition="原始数据" data-tooltip="美式逐词读音 /ˈrɑ ˈdeɪtə/　原始数据" data-pronunciation="ˈrɑ ˈdeɪtə" data-pronunciation-label="美式逐词读音" data-audio="5c60a877791b896e.mp3" aria-label="Raw data，美式逐词读音 ˈrɑ ˈdeɪtə：原始数据">Raw data</span>'
    new_rd = '<span class="vocab" role="button" tabindex="0" data-term="raw data" data-definition="原始数据" data-tooltip="美式逐词读音 /ˈrɑ ˈdeɪtə/　原始数据" data-pronunciation="ˈrɑ ˈdeɪtə" data-pronunciation-label="美式逐词读音" data-audio="5c60a877791b896e.mp3" aria-label="raw data，美式逐词读音 ˈrɑ ˈdeɪtə：原始数据">raw data</span>'
    assert text.count(old_rd) == 2, f"Raw data count mismatch: {text.count(old_rd)}"
    text = text.replace(old_rd, new_rd)
    
    # 7. schema-agnostic weave semantic pileup
    old_sa_weave = '不依赖特定模式的 <span class="vocab" role="button" tabindex="0" data-term="schema-agnostic" data-definition="不依赖特定模式的" data-tooltip="美音 /ˈskimə æˈgnɑstɪk/　不依赖特定模式的" data-pronunciation="ˈskimə æˈgnɑstɪk" data-pronunciation-label="美音" data-audio="5e376e7be1892a61.mp3" aria-label="schema-agnostic，美音 ˈskimə æˈgnɑstɪk：不依赖特定模式的">schema-agnostic</span>'
    new_sa_weave = '<span class="vocab" role="button" tabindex="0" data-term="schema-agnostic" data-definition="不依赖特定模式的" data-tooltip="美音 /ˈskimə æˈgnɑstɪk/　不依赖特定模式的" data-pronunciation="ˈskimə æˈgnɑstɪk" data-pronunciation-label="美音" data-audio="5e376e7be1892a61.mp3" aria-label="schema-agnostic，美音 ˈskimə æˈgnɑstɪk：不依赖特定模式的">schema-agnostic</span>'
    assert text.count(old_sa_weave) == 1, f"schema-agnostic weave count mismatch: {text.count(old_sa_weave)}"
    text = text.replace(old_sa_weave, new_sa_weave)
    
    p.write_text(text, encoding='utf-8')
    print('Updated articles/11/index.html')


def process_art14():
    p = ROOT / 'articles/14/index.html'
    text = p.read_text(encoding='utf-8')
    
    # 1. Mortgage Interest Rate capitalization
    old_mir = '<span class="vocab" role="button" tabindex="0" data-term="Mortgage Interest Rate" data-definition="住房抵押贷款利率" data-tooltip="美式逐词读音 /ˈmɔrgədʒ ˈɪntrəst ˈreɪt/　住房抵押贷款利率" data-pronunciation="ˈmɔrgədʒ ˈɪntrəst ˈreɪt" data-pronunciation-label="美式逐词读音" data-audio="86d154dbf6c6b3c3.mp3" aria-label="Mortgage Interest Rate，美式逐词读音 ˈmɔrgədʒ ˈɪntrəst ˈreɪt：住房抵押贷款利率">Mortgage Interest Rate</span>'
    new_mir = '<span class="vocab" role="button" tabindex="0" data-term="mortgage interest rate" data-definition="住房抵押贷款利率" data-tooltip="美式逐词读音 /ˈmɔrgədʒ ˈɪntrəst ˈreɪt/　住房抵押贷款利率" data-pronunciation="ˈmɔrgədʒ ˈɪntrəst ˈreɪt" data-pronunciation-label="美式逐词读音" data-audio="86d154dbf6c6b3c3.mp3" aria-label="mortgage interest rate，美式逐词读音 ˈmɔrgədʒ ˈɪntrəst ˈreɪt：住房抵押贷款利率">mortgage interest rate</span>'
    assert text.count(old_mir) == 2, f"Mortgage Interest Rate count mismatch: {text.count(old_mir)}"
    text = text.replace(old_mir, new_mir)
    
    # 2. undercut weave semantic pileup
    old_undercut = '竞争对手无法简单地把三档<span class="vocab" role="button" tabindex="0" data-term="undercut" data-definition="以更低价格竞争" data-tooltip="美音 /ˈʌndərˌkʌt/　以更低价格竞争" data-pronunciation="ˈʌndərˌkʌt" data-pronunciation-label="美音" data-audio="bd200945e77d5081.mp3" aria-label="undercut，美音 ˈʌndərˌkʌt：以更低价格竞争">undercut</span>全部压低而不伤害自身利润。'
    new_undercut = '竞争对手无法简单地 <span class="vocab" role="button" tabindex="0" data-term="undercut" data-definition="以更低价格竞争" data-tooltip="美音 /ˈʌndərˌkʌt/　以更低价格竞争" data-pronunciation="ˈʌndərˌkʌt" data-pronunciation-label="美音" data-audio="bd200945e77d5081.mp3" aria-label="undercut，美音 ˈʌndərˌkʌt：以更低价格竞争">undercut</span> 这三档而不伤害自身利润。'
    assert text.count(old_undercut) == 1, f"undercut count mismatch: {text.count(old_undercut)}"
    text = text.replace(old_undercut, new_undercut)
    
    # Spacing around strategically in weave: 她strategically在lineup中安排了三种服务
    old_strat = '她<span class="vocab" role="button" tabindex="0" data-term="strategically"'
    new_strat = '她 <span class="vocab" role="button" tabindex="0" data-term="strategically"'
    assert text.count(old_strat) == 1, f"strategically count mismatch: {text.count(old_strat)}"
    text = text.replace(old_strat, new_strat)
    
    old_strat_after = 'strategically</span>在<span class="vocab" role="button" tabindex="0" data-term="lineup"'
    new_strat_after = 'strategically</span> 在 <span class="vocab" role="button" tabindex="0" data-term="lineup"'
    assert text.count(old_strat_after) == 1, f"strategically after count mismatch: {text.count(old_strat_after)}"
    text = text.replace(old_strat_after, new_strat_after)
    
    old_lineup_after = 'lineup</span>中安排了三种服务'
    new_lineup_after = 'lineup</span> 中安排了三种服务'
    assert text.count(old_lineup_after) == 1, f"lineup after count mismatch: {text.count(old_lineup_after)}"
    text = text.replace(old_lineup_after, new_lineup_after)
    
    # 3. navigate an E Commerce site spelling & capitalization
    old_nav = '<span class="vocab" role="button" tabindex="0" data-term="navigate an E Commerce site" data-definition="浏览电子商务网站" data-tooltip="美式逐词读音 /ˈnævəˌgeɪt ən ˈi ˈkɑmərs ˈsaɪt/　浏览电子商务网站" data-pronunciation="ˈnævəˌgeɪt ən ˈi ˈkɑmərs ˈsaɪt" data-pronunciation-label="美式逐词读音" data-audio="39f41e31cb69d4a8.mp3" aria-label="navigate an E Commerce site，美式逐词读音 ˈnævəˌgeɪt ən ˈi ˈkɑmərs ˈsaɪt：浏览电子商务网站">navigate an E Commerce site</span>'
    new_nav = '<span class="vocab" role="button" tabindex="0" data-term="navigate an e-commerce site" data-definition="浏览电子商务网站" data-tooltip="美式逐词读音 /ˈnævəˌgeɪt ən ˈi ˈkɑmərs ˈsaɪt/　浏览电子商务网站" data-pronunciation="ˈnævəˌgeɪt ən ˈi ˈkɑmərs ˈsaɪt" data-pronunciation-label="美式逐词读音" data-audio="39f41e31cb69d4a8.mp3" aria-label="navigate an e-commerce site，美式逐词读音 ˈnævəˌgeɪt ən ˈi ˈkɑmərs ˈsaɪt：浏览电子商务网站">navigate an e-commerce site</span>'
    assert text.count(old_nav) == 2, f"navigate count mismatch: {text.count(old_nav)}"
    text = text.replace(old_nav, new_nav)
    
    # weave spacing around navigate an e-commerce site
    old_nav_weave = '在易用性测试中，一位退休人士被要求<span class="vocab" role="button" tabindex="0" data-term="navigate an e-commerce site"'
    new_nav_weave = '在易用性测试中，一位退休人士被要求 <span class="vocab" role="button" tabindex="0" data-term="navigate an e-commerce site"'
    assert text.count(old_nav_weave) == 1, f"nav weave before mismatch: {text.count(old_nav_weave)}"
    text = text.replace(old_nav_weave, new_nav_weave)
    
    old_nav_after = 'navigate an e-commerce site</span>并购买替换传感器。'
    new_nav_after = 'navigate an e-commerce site</span> 并购买替换传感器。'
    assert text.count(old_nav_after) == 1, f"nav weave after mismatch: {text.count(old_nav_after)}"
    text = text.replace(old_nav_after, new_nav_after)
    
    # 4. Capstone Project capitalization
    old_cap = '<span class="vocab" role="button" tabindex="0" data-term="Capstone Project" data-definition="毕业综合项目" data-tooltip="美式逐词读音 /ˈkæˌpstoʊn ˈprɑdʒekt/　毕业综合项目" data-pronunciation="ˈkæˌpstoʊn ˈprɑdʒekt" data-pronunciation-label="美式逐词读音" data-audio="91fc85a45f251eaf.mp3" aria-label="Capstone Project，美式逐词读音 ˈkæˌpstoʊn ˈprɑdʒekt：毕业综合项目">Capstone Project</span>'
    new_cap = '<span class="vocab" role="button" tabindex="0" data-term="capstone project" data-definition="毕业综合项目" data-tooltip="美式逐词读音 /ˈkæˌpstoʊn ˈprɑdʒekt/　毕业综合项目" data-pronunciation="ˈkæˌpstoʊn ˈprɑdʒekt" data-pronunciation-label="美式逐词读音" data-audio="91fc85a45f251eaf.mp3" aria-label="capstone project，美式逐词读音 ˈkæˌpstoʊn ˈprɑdʒekt：毕业综合项目">capstone project</span>'
    assert text.count(old_cap) == 2, f"Capstone count mismatch: {text.count(old_cap)}"
    text = text.replace(old_cap, new_cap)
    
    # 5. procedural weave phrasing
    old_proc = '他们把延期作为一项<span class="vocab" role="button" tabindex="0" data-term="procedural" data-definition="程序上的" data-tooltip="美音 /prəˈsidʒərəl/　程序上的" data-pronunciation="prəˈsidʒərəl" data-pronunciation-label="美音" data-audio="b68549c51ae21ce4.mp3" aria-label="procedural，美音 prəˈsidʒərəl：程序上的">procedural</span>性决定：'
    new_proc = '他们把延期作为一项 <span class="vocab" role="button" tabindex="0" data-term="procedural" data-definition="程序上的" data-tooltip="美音 /prəˈsidʒərəl/　程序上的" data-pronunciation="prəˈsidʒərəl" data-pronunciation-label="美音" data-audio="b68549c51ae21ce4.mp3" aria-label="procedural，美音 prəˈsidʒərəl：程序上的">procedural</span> 决定：'
    assert text.count(old_proc) == 1, f"proc count mismatch: {text.count(old_proc)}"
    text = text.replace(old_proc, new_proc)
    
    p.write_text(text, encoding='utf-8')
    print('Updated articles/14/index.html')


def process_art15():
    p = ROOT / 'articles/15/index.html'
    text = p.read_text(encoding='utf-8')
    
    # 1. sake definition & weave phrasing
    old_sake_span = '<span class="vocab" role="button" tabindex="0" data-term="sake" data-definition="为了" data-tooltip="美音 /ˈseɪk/　为了" data-pronunciation="ˈseɪk" data-pronunciation-label="美音" data-audio="cef2e28b43f00b6c.mp3" aria-label="sake，美音 ˈseɪk：为了">sake</span>'
    new_sake_span = '<span class="vocab" role="button" tabindex="0" data-term="sake" data-definition="缘故；起见" data-tooltip="美音 /ˈseɪk/　缘故；起见" data-pronunciation="ˈseɪk" data-pronunciation-label="美音" data-audio="cef2e28b43f00b6c.mp3" aria-label="sake，美音 ˈseɪk：缘故；起见">sake</span>'
    assert text.count(old_sake_span) == 2, f"sake count mismatch: {text.count(old_sake_span)}"
    text = text.replace(old_sake_span, new_sake_span)
    
    # In Weave: new_sake_span + '公平比较，' -> '为了公平比较的 ' + new_sake_span + '，'
    old_sake_weave = f'{new_sake_span}公平比较，'
    new_sake_weave = f'为了公平比较的 {new_sake_span}，'
    assert text.count(old_sake_weave) == 1, f"sake weave mismatch: {text.count(old_sake_weave)}"
    text = text.replace(old_sake_weave, new_sake_weave)
    
    # 2. recipient weave semantic pileup
    old_recip_weave = '而每位调查对象<span class="vocab" role="button" tabindex="0" data-term="recipient" data-definition="调查对象；接收者" data-tooltip="美音 /rəˈsɪpiənt/　调查对象；接收者" data-pronunciation="rəˈsɪpiənt" data-pronunciation-label="美音" data-audio="665d0698dbc8fb95.mp3" aria-label="recipient，美音 rəˈsɪpiənt：调查对象；接收者">recipient</span>都会看到相同的隐私通知。'
    new_recip_weave = '而每位 <span class="vocab" role="button" tabindex="0" data-term="recipient" data-definition="调查对象；接收者" data-tooltip="美音 /rəˈsɪpiənt/　调查对象；接收者" data-pronunciation="rəˈsɪpiənt" data-pronunciation-label="美音" data-audio="665d0698dbc8fb95.mp3" aria-label="recipient，美音 rəˈsɪpiənt：调查对象；接收者">recipient</span> 都会看到相同的隐私通知。'
    assert text.count(old_recip_weave) == 1, f"recip weave mismatch: {text.count(old_recip_weave)}"
    text = text.replace(old_recip_weave, new_recip_weave)
    
    # 3. Avatar capitalization
    old_avatar = '<span class="vocab" role="button" tabindex="0" data-term="Avatar" data-definition="数字化身" data-tooltip="美音 /ˈævəˌtɑr/　数字化身" data-pronunciation="ˈævəˌtɑr" data-pronunciation-label="美音" data-audio="87bbe879c7a5f578.mp3" aria-label="Avatar，美音 ˈævəˌtɑr：数字化身">Avatar</span>'
    new_avatar = '<span class="vocab" role="button" tabindex="0" data-term="avatar" data-definition="数字化身" data-tooltip="美音 /ˈævəˌtɑr/　数字化身" data-pronunciation="ˈævəˌtɑr" data-pronunciation-label="美音" data-audio="87bbe879c7a5f578.mp3" aria-label="avatar，美音 ˈævəˌtɑr：数字化身">avatar</span>'
    assert text.count(old_avatar) == 2, f"Avatar count mismatch: {text.count(old_avatar)}"
    text = text.replace(old_avatar, new_avatar)
    
    # 4. a vast array of / on top of weave syntax
    old_vast_weave = '<span class="vocab" role="button" tabindex="0" data-term="a vast array of" data-definition="种类繁多的" data-tooltip="美式逐词读音 /ə ˈvæst ərˈeɪ əv/　种类繁多的" data-pronunciation="ə ˈvæst ərˈeɪ əv" data-pronunciation-label="美式逐词读音" data-audio="e98e7fa174c0092a.mp3" aria-label="a vast array of，美式逐词读音 ə ˈvæst ərˈeɪ əv：种类繁多的">a vast array of</span>设备则<span class="vocab" role="button" tabindex="0" data-term="on top of" data-definition="在……上面" data-tooltip="美式逐词读音 /ˈɑn ˈtɑp əv/　在……上面" data-pronunciation="ˈɑn ˈtɑp əv" data-pronunciation-label="美式逐词读音" data-audio="1fba66d7c9b2768c.mp3" aria-label="on top of，美式逐词读音 ˈɑn ˈtɑp əv：在……上面">on top of</span>相同的桌面整齐摆放。'
    new_vast_weave = '<span class="vocab" role="button" tabindex="0" data-term="a vast array of" data-definition="种类繁多的" data-tooltip="美式逐词读音 /ə ˈvæst ərˈeɪ əv/　种类繁多的" data-pronunciation="ə ˈvæst ərˈeɪ əv" data-pronunciation-label="美式逐词读音" data-audio="e98e7fa174c0092a.mp3" aria-label="a vast array of，美式逐词读音 ə ˈvæst ərˈeɪ əv：种类繁多的">a vast array of</span> 设备则整齐摆放在 <span class="vocab" role="button" tabindex="0" data-term="on top of" data-definition="在……上面" data-tooltip="美式逐词读音 /ˈɑn ˈtɑp əv/　在……上面" data-pronunciation="ˈɑn ˈtɑp əv" data-pronunciation-label="美式逐词读音" data-audio="1fba66d7c9b2768c.mp3" aria-label="on top of，美式逐词读音 ˈɑn ˈtɑp əv：在……上面">on top of</span> 相同的桌面上。'
    assert text.count(old_vast_weave) == 1, f"vast weave mismatch: {text.count(old_vast_weave)}"
    text = text.replace(old_vast_weave, new_vast_weave)
    
    p.write_text(text, encoding='utf-8')
    print('Updated articles/15/index.html')


def process_art16():
    p = ROOT / 'articles/16/index.html'
    text = p.read_text(encoding='utf-8')
    
    # 1. innocent lives phoneme error
    old_lives = '<span class="vocab" role="button" tabindex="0" data-term="innocent lives" data-definition="无辜生命" data-tooltip="美式逐词读音 /ˈɪnəsənt ˈlɪvz/　无辜生命" data-pronunciation="ˈɪnəsənt ˈlɪvz" data-pronunciation-label="美式逐词读音" data-audio="46a031745ec34465.mp3" aria-label="innocent lives，美式逐词读音 ˈɪnəsənt ˈlɪvz：无辜生命">innocent lives</span>'
    new_lives = '<span class="vocab" role="button" tabindex="0" data-term="innocent lives" data-definition="无辜生命" data-tooltip="美式逐词读音 /ˈɪnəsənt ˈlaɪvz/　无辜生命" data-pronunciation="ˈɪnəsənt ˈlaɪvz" data-pronunciation-label="美式逐词读音" data-audio="46a031745ec34465.mp3" aria-label="innocent lives，美式逐词读音 ˈɪnəsənt ˈlaɪvz：无辜生命">innocent lives</span>'
    assert text.count(old_lives) == 2, f"lives count mismatch: {text.count(old_lives)}"
    text = text.replace(old_lives, new_lives)
    
    # 2. kart missing primary stress
    old_kart = '<span class="vocab" role="button" tabindex="0" data-term="kart" data-definition="小型赛车" data-pronunciation="kɑrt" data-pronunciation-label="美音" data-tooltip="美音 /kɑrt/　小型赛车" data-audio="db21d09d7fb2b98b.mp3" aria-label="kart，美音 kɑrt：小型赛车">kart</span>'
    new_kart = '<span class="vocab" role="button" tabindex="0" data-term="kart" data-definition="小型赛车" data-pronunciation="ˈkɑrt" data-pronunciation-label="美音" data-tooltip="美音 /ˈkɑrt/　小型赛车" data-audio="db21d09d7fb2b98b.mp3" aria-label="kart，美音 ˈkɑrt：小型赛车">kart</span>'
    assert text.count(old_kart) == 2, f"kart count mismatch: {text.count(old_kart)}"
    text = text.replace(old_kart, new_kart)
    
    # 3 & 4. reach out to sb: missing stress on content words + wrong label
    old_reach = '<span class="vocab" role="button" tabindex="0" data-term="reach out to sb" data-definition="联系某人" data-pronunciation="ritʃ aʊt tu ˈsʌmbədi" data-pronunciation-label="美音" data-tooltip="美音 /ritʃ aʊt tu ˈsʌmbədi/　联系某人" data-audio="40e05da6c5a40d91.mp3" aria-label="reach out to sb，美音 ritʃ aʊt tu ˈsʌmbədi：联系某人">reach out to sb</span>'
    new_reach = '<span class="vocab" role="button" tabindex="0" data-term="reach out to sb" data-definition="联系某人" data-pronunciation="ˈritʃ ˈaʊt tu ˈsʌmbədi" data-pronunciation-label="美式逐词读音" data-tooltip="美式逐词读音 /ˈritʃ ˈaʊt tu ˈsʌmbədi/　联系某人" data-audio="40e05da6c5a40d91.mp3" aria-label="reach out to sb，美式逐词读音 ˈritʃ ˈaʊt tu ˈsʌmbədi：联系某人">reach out to sb</span>'
    assert text.count(old_reach) == 2, f"reach count mismatch: {text.count(old_reach)}"
    text = text.replace(old_reach, new_reach)
    
    # 5. easy peasy: wrong label
    old_easy = '<span class="vocab" role="button" tabindex="0" data-term="easy peasy" data-definition="轻而易举的" data-pronunciation="ˈizi ˈpizi" data-pronunciation-label="美音" data-tooltip="美音 /ˈizi ˈpizi/　轻而易举的" data-audio="2c0f011b305e0f6b.mp3" aria-label="easy peasy，美音 ˈizi ˈpizi：轻而易举的">easy peasy</span>'
    new_easy = '<span class="vocab" role="button" tabindex="0" data-term="easy peasy" data-definition="轻而易举的" data-pronunciation="ˈizi ˈpizi" data-pronunciation-label="美式逐词读音" data-tooltip="美式逐词读音 /ˈizi ˈpizi/　轻而易举的" data-audio="2c0f011b305e0f6b.mp3" aria-label="easy peasy，美式逐词读音 ˈizi ˈpizi：轻而易举的">easy peasy</span>'
    assert text.count(old_easy) == 2, f"easy count mismatch: {text.count(old_easy)}"
    text = text.replace(old_easy, new_easy)
    
    # 6. as required for weave semantic pileup
    old_req = '他们只为每个岗位发放<span class="vocab" role="button" tabindex="0" data-term="as required for" data-definition="按……所需" data-tooltip="美式逐词读音 /əz riˈkwaɪərd fər/　按……所需" data-pronunciation="əz riˈkwaɪərd fər" data-pronunciation-label="美式逐词读音" data-audio="8a79ae0de50c55d6.mp3" aria-label="as required for，美式逐词读音 əz riˈkwaɪərd fər：按……所需">as required for</span>当前任务所需的权限'
    new_req = '他们只为每个岗位发放 <span class="vocab" role="button" tabindex="0" data-term="as required for" data-definition="按……所需" data-tooltip="美式逐词读音 /əz riˈkwaɪərd fər/　按……所需" data-pronunciation="əz riˈkwaɪərd fər" data-pronunciation-label="美式逐词读音" data-audio="8a79ae0de50c55d6.mp3" aria-label="as required for，美式逐词读音 əz riˈkwaɪərd fər：按……所需">as required for</span> 当前任务的权限'
    assert text.count(old_req) == 1, f"req count mismatch: {text.count(old_req)}"
    text = text.replace(old_req, new_req)
    
    # 7. all the way spacing in weave
    old_atw = '并<span class="vocab" role="button" tabindex="0" data-term="all the way" data-definition="自始至终" data-tooltip="美式逐词读音 /ˈɔl ðə ˈweɪ/　自始至终" data-pronunciation="ˈɔl ðə ˈweɪ" data-pronunciation-label="美式逐词读音" data-audio="3bbdaa739119735d.mp3" aria-label="all the way，美式逐词读音 ˈɔl ðə ˈweɪ：自始至终">all the way</span>记录'
    new_atw = '并 <span class="vocab" role="button" tabindex="0" data-term="all the way" data-definition="自始至终" data-tooltip="美式逐词读音 /ˈɔl ðə ˈweɪ/　自始至终" data-pronunciation="ˈɔl ðə ˈweɪ" data-pronunciation-label="美式逐词读音" data-audio="3bbdaa739119735d.mp3" aria-label="all the way，美式逐词读音 ˈɔl ðə ˈweɪ：自始至终">all the way</span> 记录'
    assert text.count(old_atw) == 1, f"atw count mismatch: {text.count(old_atw)}"
    text = text.replace(old_atw, new_atw)
    
    p.write_text(text, encoding='utf-8')
    print('Updated articles/16/index.html')

if __name__ == '__main__':
    process_art11()
    process_art14()
    process_art15()
    process_art16()
    print('HTML updates complete.')
