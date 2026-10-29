#!/usr/bin/env python3
import json, re
from pathlib import Path

ROOT = Path('/workspace/ce-qa')
BATCH_E_DIR = ROOT / 'qa/batch-E'
BATCH_E_DIR.mkdir(parents=True, exist_ok=True)

# 1. Modify articles/17/index.html
art17_path = ROOT / 'articles/17/index.html'
art17_html = art17_path.read_text(encoding='utf-8')

# ISSUE-17-001: Reserve a room of hotel
# Change label from 美音 to 美式逐词读音, and hoʊˈtɛl to hoʊˈtel
old_span_17_1 = 'data-term="Reserve a room of hotel" data-definition="错误表达：预订酒店房间" data-pronunciation="rɪˈzɜːrv ə rum əv hoʊˈtɛl" data-pronunciation-label="美音" data-tooltip="美音 /rɪˈzɜːrv ə rum əv hoʊˈtɛl/　错误表达：预订酒店房间" data-audio="f9f87ea1669e1996.mp3" aria-label="Reserve a room of hotel，美音 rɪˈzɜːrv ə rum əv hoʊˈtɛl：错误表达：预订酒店房间"'
new_span_17_1 = 'data-term="Reserve a room of hotel" data-definition="错误表达：预订酒店房间" data-pronunciation="rɪˈzɜːrv ə rum əv hoʊˈtel" data-pronunciation-label="美式逐词读音" data-tooltip="美式逐词读音 /rɪˈzɜːrv ə rum əv hoʊˈtel/　错误表达：预订酒店房间" data-audio="f9f87ea1669e1996.mp3" aria-label="Reserve a room of hotel，美式逐词读音 rɪˈzɜːrv ə rum əv hoʊˈtel：错误表达：预订酒店房间"'
assert old_span_17_1 in art17_html, "old_span_17_1 not found"
art17_html = art17_html.replace(old_span_17_1, new_span_17_1)

# ISSUE-17-002: Square Feet -> square feet (both weave and english)
old_span_17_2 = '<span class="vocab" role="button" tabindex="0" data-term="Square Feet" data-definition="平方英尺" data-tooltip="美式逐词读音 /ˈskwer ˈfit/　平方英尺" data-pronunciation="ˈskwer ˈfit" data-pronunciation-label="美式逐词读音" data-audio="508ef35aa7731654.mp3" aria-label="Square Feet，美式逐词读音 ˈskwer ˈfit：平方英尺">Square Feet</span>'
new_span_17_2 = '<span class="vocab" role="button" tabindex="0" data-term="square feet" data-definition="平方英尺" data-tooltip="美式逐词读音 /ˈskwer ˈfit/　平方英尺" data-pronunciation="ˈskwer ˈfit" data-pronunciation-label="美式逐词读音" data-audio="508ef35aa7731654.mp3" aria-label="square feet，美式逐词读音 ˈskwer ˈfit：平方英尺">square feet</span>'
assert art17_html.count(old_span_17_2) == 2, f"old_span_17_2 count is {art17_html.count(old_span_17_2)}"
art17_html = art17_html.replace(old_span_17_2, new_span_17_2)

# ISSUE-17-003: illuminate ˌɪˈlumɪnɪt -> ɪˈluməˌneɪt
old_span_17_3 = 'data-term="illuminate" data-definition="照亮" data-tooltip="美音 /ˌɪˈlumɪnɪt/　照亮" data-pronunciation="ˌɪˈlumɪnɪt" data-pronunciation-label="美音" data-audio="61fbcf5ce1d2fb73.mp3" aria-label="illuminate，美音 ˌɪˈlumɪnɪt：照亮"'
new_span_17_3 = 'data-term="illuminate" data-definition="照亮" data-tooltip="美音 /ɪˈluməˌneɪt/　照亮" data-pronunciation="ɪˈluməˌneɪt" data-pronunciation-label="美音" data-audio="61fbcf5ce1d2fb73.mp3" aria-label="illuminate，美音 ɪˈluməˌneɪt：照亮"'
assert art17_html.count(old_span_17_3) == 2, f"old_span_17_3 count is {art17_html.count(old_span_17_3)}"
art17_html = art17_html.replace(old_span_17_3, new_span_17_3)

# ISSUE-17-004: degenerate dɪˈdʒenərət -> dɪˈdʒenəˌreɪt
old_span_17_4 = 'data-term="degenerate" data-definition="恶化" data-tooltip="美音 /dɪˈdʒenərət/　恶化" data-pronunciation="dɪˈdʒenərət" data-pronunciation-label="美音" data-audio="a8e52e461ebaf1dc.mp3" aria-label="degenerate，美音 dɪˈdʒenərət：恶化"'
new_span_17_4 = 'data-term="degenerate" data-definition="恶化" data-tooltip="美音 /dɪˈdʒenəˌreɪt/　恶化" data-pronunciation="dɪˈdʒenəˌreɪt" data-pronunciation-label="美音" data-audio="a8e52e461ebaf1dc.mp3" aria-label="degenerate，美音 dɪˈdʒenəˌreɪt：恶化"'
assert art17_html.count(old_span_17_4) == 2, f"old_span_17_4 count is {art17_html.count(old_span_17_4)}"
art17_html = art17_html.replace(old_span_17_4, new_span_17_4)

# ISSUE-17-005: 微 perturbation 化 -> 微小 perturbation
old_w_17_5 = '日程中的每次微<span class="vocab" role="button" tabindex="0" data-term="perturbation" data-definition="小变动" data-tooltip="美音 /ˌpɜːrtərˈbeɪʃən/　小变动" data-pronunciation="ˌpɜːrtərˈbeɪʃən" data-pronunciation-label="美音" data-audio="397885442cf31c16.mp3" aria-label="perturbation，美音 ˌpɜːrtərˈbeɪʃən：小变动">perturbation</span>化都会让新志愿者困惑。'
new_w_17_5 = '日程中的每次微小<span class="vocab" role="button" tabindex="0" data-term="perturbation" data-definition="小变动" data-tooltip="美音 /ˌpɜːrtərˈbeɪʃən/　小变动" data-pronunciation="ˌpɜːrtərˈbeɪʃən" data-pronunciation-label="美音" data-audio="397885442cf31c16.mp3" aria-label="perturbation，美音 ˌpɜːrtərˈbeɪʃən：小变动">perturbation</span>都会让新志愿者困惑。'
assert old_w_17_5 in art17_html, "old_w_17_5 not found"
art17_html = art17_html.replace(old_w_17_5, new_w_17_5)

# ISSUE-17-006: defendable dɪˈfɛndəbəl -> dɪˈfendəbəl
old_span_17_6 = 'data-term="defendable" data-definition="站得住脚的" data-pronunciation="dɪˈfɛndəbəl" data-pronunciation-label="美音" data-tooltip="美音 /dɪˈfɛndəbəl/　站得住脚的" data-audio="08863e93547ff772.mp3" aria-label="defendable，美音 dɪˈfɛndəbəl：站得住脚的"'
new_span_17_6 = 'data-term="defendable" data-definition="站得住脚的" data-pronunciation="dɪˈfendəbəl" data-pronunciation-label="美音" data-tooltip="美音 /dɪˈfendəbəl/　站得住脚的" data-audio="08863e93547ff772.mp3" aria-label="defendable，美音 dɪˈfendəbəl：站得住脚的"'
assert art17_html.count(old_span_17_6) == 2, f"old_span_17_6 count is {art17_html.count(old_span_17_6)}"
art17_html = art17_html.replace(old_span_17_6, new_span_17_6)

# ISSUE-17-007 & 17-008: 能否 can be ported to -> 是否 can be ported to, and 她 subscribe to 一项...
old_w_17_7_8 = '团队询问代码能否<span class="vocab" role="button" tabindex="0" data-term="can be ported to" data-definition="可以移植到" data-tooltip="美式逐词读音 /kən ˈbi ˈpɔrtɪd tə/　可以移植到" data-pronunciation="kən ˈbi ˈpɔrtɪd tə" data-pronunciation-label="美式逐词读音" data-audio="c6ec405fc64c8e51.mp3" aria-label="can be ported to，美式逐词读音 kən ˈbi ˈpɔrtɪd tə：可以移植到">can be ported to</span>旧设备上。玛雅说可以，前提是界面在安全审查中足够<span class="vocab" role="button" tabindex="0" data-term="defendable" data-definition="站得住脚的" data-pronunciation="dɪˈfendəbəl" data-pronunciation-label="美音" data-tooltip="美音 /dɪˈfendəbəl/　站得住脚的" data-audio="08863e93547ff772.mp3" aria-label="defendable，美音 dɪˈfendəbəl：站得住脚的">defendable</span>，经得起质疑。她<span class="vocab" role="button" tabindex="0" data-term="subscribe to" data-definition="赞同" data-tooltip="美式逐词读音 /səˈbskraɪb tə/　赞同" data-pronunciation="səˈbskraɪb tə" data-pronunciation-label="美式逐词读音" data-audio="d0a3d51e2cff1b0e.mp3" aria-label="subscribe to，美式逐词读音 səˈbskraɪb tə：赞同">subscribe to</span>继续使用现有硬件，让乡村机构也能<span class="vocab" role="button" tabindex="0" data-term="take advantage of" data-definition="利用" data-tooltip="美式逐词读音 /ˈteɪk æˈdvæntɪdʒ əv/　利用" data-pronunciation="ˈteɪk æˈdvæntɪdʒ əv" data-pronunciation-label="美式逐词读音" data-audio="7b35e2ff192e7031.mp3" aria-label="take advantage of，美式逐词读音 ˈteɪk æˈdvæntɪdʒ əv：利用">take advantage of</span>同一套警报的方案；'
new_w_17_7_8 = '团队询问代码是否<span class="vocab" role="button" tabindex="0" data-term="can be ported to" data-definition="可以移植到" data-tooltip="美式逐词读音 /kən ˈbi ˈpɔrtɪd tə/　可以移植到" data-pronunciation="kən ˈbi ˈpɔrtɪd tə" data-pronunciation-label="美式逐词读音" data-audio="c6ec405fc64c8e51.mp3" aria-label="can be ported to，美式逐词读音 kən ˈbi ˈpɔrtɪd tə：可以移植到">can be ported to</span>旧设备上。玛雅说可以，前提是界面在安全审查中足够<span class="vocab" role="button" tabindex="0" data-term="defendable" data-definition="站得住脚的" data-pronunciation="dɪˈfendəbəl" data-pronunciation-label="美音" data-tooltip="美音 /dɪˈfendəbəl/　站得住脚的" data-audio="08863e93547ff772.mp3" aria-label="defendable，美音 dɪˈfendəbəl：站得住脚的">defendable</span>，经得起质疑。她<span class="vocab" role="button" tabindex="0" data-term="subscribe to" data-definition="赞同" data-tooltip="美式逐词读音 /səˈbskraɪb tə/　赞同" data-pronunciation="səˈbskraɪb tə" data-pronunciation-label="美式逐词读音" data-audio="d0a3d51e2cff1b0e.mp3" aria-label="subscribe to，美式逐词读音 səˈbskraɪb tə：赞同">subscribe to</span>一项继续使用现有硬件、让乡村机构也能<span class="vocab" role="button" tabindex="0" data-term="take advantage of" data-definition="利用" data-tooltip="美式逐词读音 /ˈteɪk æˈdvæntɪdʒ əv/　利用" data-pronunciation="ˈteɪk æˈdvæntɪdʒ əv" data-pronunciation-label="美式逐词读音" data-audio="7b35e2ff192e7031.mp3" aria-label="take advantage of，美式逐词读音 ˈteɪk æˈdvæntɪdʒ əv：利用">take advantage of</span>同一套警报的方案；'
assert old_w_17_7_8 in art17_html, "old_w_17_7_8 not found"
art17_html = art17_html.replace(old_w_17_7_8, new_w_17_7_8)

art17_path.write_text(art17_html, encoding='utf-8')
print("Updated articles/17/index.html")

# 2. Modify articles/18/index.html
art18_path = ROOT / 'articles/18/index.html'
art18_html = art18_path.read_text(encoding='utf-8')

# ISSUE-18-001 & ISSUE-18-002: orbital placement & fission span placement
old_w_18_1_2 = '它<span class="vocab" role="button" tabindex="0" data-term="orbital" data-definition="眼眶的" data-tooltip="美音 /ˈɔrbətəl/　眼眶的" data-pronunciation="ˈɔrbətəl" data-pronunciation-label="美音" data-audio="a24e63c5bef69d67.mp3" aria-label="orbital，美音 ˈɔrbətəl：眼眶的">orbital</span>周围的肿胀看起来令人担心，但团队没有让最初的<span class="vocab" role="button" tabindex="0" data-term="disgust" data-definition="厌恶" data-tooltip="美音 /dɪˈsgʌst/　厌恶" data-pronunciation="dɪˈsgʌst" data-pronunciation-label="美音" data-audio="b2dfe878c689fbab.mp3" aria-label="disgust，美音 dɪˈsgʌst：厌恶">disgust</span>或恐惧左右判断。他们利用相机网络远距离观察动物，把这种远程观察当作判断病情的<span class="vocab" role="button" tabindex="0" data-term="leverage" data-definition="有利手段" data-tooltip="美音 /ˈlevərɪdʒ/　有利手段" data-pronunciation="ˈlevərɪdʒ" data-pronunciation-label="美音" data-audio="3d192e1294672d33.mp3" aria-label="leverage，美音 ˈlevərɪdʒ：有利手段">leverage</span>，并把它的情况与当地<span class="vocab" role="button" tabindex="0" data-term="mortality" data-definition="死亡率" data-tooltip="美音 /mɔˈrtæləti/　死亡率" data-pronunciation="mɔˈrtæləti" data-pronunciation-label="美音" data-audio="2b18339675891662.mp3" aria-label="mortality，美音 mɔˈrtæləti：死亡率">mortality</span>记录对照。后来，显微镜下一个正在<span class="vocab" role="button" tabindex="0" data-term="fission" data-definition="分裂" data-tooltip="美音 /ˈfɪʃən/　分裂" data-pronunciation="ˈfɪʃən" data-pronunciation-label="美音" data-audio="a796f2cd25eeaf21.mp3" aria-label="fission，美音 ˈfɪʃən：分裂">fission</span>的细胞看起来像裂变，但证实与此无关。'
new_w_18_1_2 = '它眼眶周围的<span class="vocab" role="button" tabindex="0" data-term="orbital" data-definition="眼眶的" data-tooltip="美音 /ˈɔrbətəl/　眼眶的" data-pronunciation="ˈɔrbətəl" data-pronunciation-label="美音" data-audio="a24e63c5bef69d67.mp3" aria-label="orbital，美音 ˈɔrbətəl：眼眶的">orbital</span>肿胀看起来令人担心，但团队没有让最初的<span class="vocab" role="button" tabindex="0" data-term="disgust" data-definition="厌恶" data-tooltip="美音 /dɪˈsgʌst/　厌恶" data-pronunciation="dɪˈsgʌst" data-pronunciation-label="美音" data-audio="b2dfe878c689fbab.mp3" aria-label="disgust，美音 dɪˈsgʌst：厌恶">disgust</span>或恐惧左右判断。他们利用相机网络远距离观察动物，把这种远程观察当作判断病情的<span class="vocab" role="button" tabindex="0" data-term="leverage" data-definition="有利手段" data-tooltip="美音 /ˈlevərɪdʒ/　有利手段" data-pronunciation="ˈlevərɪdʒ" data-pronunciation-label="美音" data-audio="3d192e1294672d33.mp3" aria-label="leverage，美音 ˈlevərɪdʒ：有利手段">leverage</span>，并把它的情况与当地<span class="vocab" role="button" tabindex="0" data-term="mortality" data-definition="死亡率" data-tooltip="美音 /mɔˈrtæləti/　死亡率" data-pronunciation="mɔˈrtæləti" data-pronunciation-label="美音" data-audio="2b18339675891662.mp3" aria-label="mortality，美音 mɔˈrtæləti：死亡率">mortality</span>记录对照。后来，显微镜下一个正在分裂的细胞看起来像<span class="vocab" role="button" tabindex="0" data-term="fission" data-definition="分裂" data-tooltip="美音 /ˈfɪʃən/　分裂" data-pronunciation="ˈfɪʃən" data-pronunciation-label="美音" data-audio="a796f2cd25eeaf21.mp3" aria-label="fission，美音 ˈfɪʃən：分裂">fission</span>，但证实与此无关。'
assert old_w_18_1_2 in art18_html, "old_w_18_1_2 not found"
art18_html = art18_html.replace(old_w_18_1_2, new_w_18_1_2)

# ISSUE-18-003: surrogate 替 -> 充当 surrogate ，接替
old_w_18_3 = '在营地里，一名当地协调员<span class="vocab" role="button" tabindex="0" data-term="surrogate" data-definition="临时代理人；替代者" data-tooltip="美音 /ˈsɜːrəgət/　临时代理人；替代者" data-pronunciation="ˈsɜːrəgət" data-pronunciation-label="美音" data-audio="8dc7e1ff18ccb788.mp3" aria-label="surrogate，美音 ˈsɜːrəgət：临时代理人；替代者">surrogate</span>替受伤的后勤经理，'
new_w_18_3 = '在营地里，一名当地协调员充当<span class="vocab" role="button" tabindex="0" data-term="surrogate" data-definition="临时代理人；替代者" data-tooltip="美音 /ˈsɜːrəgət/　临时代理人；替代者" data-pronunciation="ˈsɜːrəgət" data-pronunciation-label="美音" data-audio="8dc7e1ff18ccb788.mp3" aria-label="surrogate，美音 ˈsɜːrəgət：临时代理人；替代者">surrogate</span>，接替受伤的后勤经理，'
assert old_w_18_3 in art18_html, "old_w_18_3 not found"
art18_html = art18_html.replace(old_w_18_3, new_w_18_3)

# ISSUE-18-004: 也会有护士 attend to 。 -> 也会有护士 attend to 任何感到不适的参与者。
old_w_18_4 = '测试过程中如有人不适，也会有护士<span class="vocab" role="button" tabindex="0" data-term="attend to" data-definition="照料" data-tooltip="美式逐词读音 /əˈtend tə/　照料" data-pronunciation="əˈtend tə" data-pronunciation-label="美式逐词读音" data-audio="bf98f613a69f00e4.mp3" aria-label="attend to，美式逐词读音 əˈtend tə：照料">attend to</span>。</p>'
new_w_18_4 = '测试过程中如有人不适，也会有护士<span class="vocab" role="button" tabindex="0" data-term="attend to" data-definition="照料" data-tooltip="美式逐词读音 /əˈtend tə/　照料" data-pronunciation="əˈtend tə" data-pronunciation-label="美式逐词读音" data-audio="bf98f613a69f00e4.mp3" aria-label="attend to，美式逐词读音 əˈtend tə：照料">attend to</span>任何感到不适的参与者。</p>'
assert old_w_18_4 in art18_html, "old_w_18_4 not found"
art18_html = art18_html.replace(old_w_18_4, new_w_18_4)

# ISSUE-18-005: 面无 poker face -> 始终保持着 poker face
old_w_18_5 = '陈医生读到冒犯性的旧记录时面无<span class="vocab" role="button" tabindex="0" data-term="poker face" data-definition="不露声色的表情" data-tooltip="美式逐词读音 /ˈpoʊkər ˈfeɪs/　不露声色的表情" data-pronunciation="ˈpoʊkər ˈfeɪs" data-pronunciation-label="美式逐词读音" data-audio="d3e935675d9e1c4d.mp3" aria-label="poker face，美式逐词读音 ˈpoʊkər ˈfeɪs：不露声色的表情">poker face</span>，'
new_w_18_5 = '陈医生读到冒犯性的旧记录时始终保持着<span class="vocab" role="button" tabindex="0" data-term="poker face" data-definition="不露声色的表情" data-tooltip="美式逐词读音 /ˈpoʊkər ˈfeɪs/　不露声色的表情" data-pronunciation="ˈpoʊkər ˈfeɪs" data-pronunciation-label="美式逐词读音" data-audio="d3e935675d9e1c4d.mp3" aria-label="poker face，美式逐词读音 ˈpoʊkər ˈfeɪs：不露声色的表情">poker face</span>，'
assert old_w_18_5 in art18_html, "old_w_18_5 not found"
art18_html = art18_html.replace(old_w_18_5, new_w_18_5)

# ISSUE-18-006: extensive 的研究报告... 仍处于 dominant 地位... identical ，
old_w_18_6 = '<p data-paragraph="0" lang="zh-CN">在社区诊所，莉娅协助把一份内容<span class="vocab" role="button" tabindex="0" data-term="extensive" data-definition="广泛的" data-tooltip="美音 /ɪˈkstensɪv/　广泛的" data-pronunciation="ɪˈkstensɪv" data-pronunciation-label="美音" data-audio="3ce256e216447bb7.mp3" aria-label="extensive，美音 ɪˈkstensɪv：广泛的">extensive</span>研究报告整理成便于员工消化的一<span class="vocab" role="button" tabindex="0" data-term="chunk" data-definition="大块内容" data-tooltip="美音 /ˈtʃʌŋk/　大块内容" data-pronunciation="ˈtʃʌŋk" data-pronunciation-label="美音" data-audio="a80277259160538f.mp3" aria-label="chunk，美音 ˈtʃʌŋk：大块内容">chunk</span>材料。证据涵盖很广的需求<span class="vocab" role="button" tabindex="0" data-term="spectrum" data-definition="范围" data-tooltip="美音 /ˈspektrəm/　范围" data-pronunciation="ˈspektrəm" data-pronunciation-label="美音" data-audio="962dbe76a667b2ff.mp3" aria-label="spectrum，美音 ˈspektrəm：范围">spectrum</span>，但有一个风险因素仍<span class="vocab" role="button" tabindex="0" data-term="dominant" data-definition="占主导的" data-tooltip="美音 /ˈdɑmənənt/　占主导的" data-pronunciation="ˈdɑmənənt" data-pronunciation-label="美音" data-audio="04731bc4ce6b2c98.mp3" aria-label="dominant，美音 ˈdɑmənənt：占主导的">dominant</span>地位。两组数据看上去<span class="vocab" role="button" tabindex="0" data-term="identical" data-definition="完全相同的" data-tooltip="美音 /aɪˈdentɪkəl/　完全相同的" data-pronunciation="aɪˈdentɪkəl" data-pronunciation-label="美音" data-audio="319e2ba078f51cfa.mp3" aria-label="identical，美音 aɪˈdentɪkəl：完全相同的">identical</span>一样，'
new_w_18_6 = '<p data-paragraph="0" lang="zh-CN">在社区诊所，莉娅协助把一份内容<span class="vocab" role="button" tabindex="0" data-term="extensive" data-definition="广泛的" data-tooltip="美音 /ɪˈkstensɪv/　广泛的" data-pronunciation="ɪˈkstensɪv" data-pronunciation-label="美音" data-audio="3ce256e216447bb7.mp3" aria-label="extensive，美音 ɪˈkstensɪv：广泛的">extensive</span>的研究报告整理成便于员工消化的一大<span class="vocab" role="button" tabindex="0" data-term="chunk" data-definition="大块内容" data-tooltip="美音 /ˈtʃʌŋk/　大块内容" data-pronunciation="ˈtʃʌŋk" data-pronunciation-label="美音" data-audio="a80277259160538f.mp3" aria-label="chunk，美音 ˈtʃʌŋk：大块内容">chunk</span>材料。证据涵盖很广的需求<span class="vocab" role="button" tabindex="0" data-term="spectrum" data-definition="范围" data-tooltip="美音 /ˈspektrəm/　范围" data-pronunciation="ˈspektrəm" data-pronunciation-label="美音" data-audio="962dbe76a667b2ff.mp3" aria-label="spectrum，美音 ˈspektrəm：范围">spectrum</span>，但有一个风险因素仍处于<span class="vocab" role="button" tabindex="0" data-term="dominant" data-definition="占主导的" data-tooltip="美音 /ˈdɑmənənt/　占主导的" data-pronunciation="ˈdɑmənənt" data-pronunciation-label="美音" data-audio="04731bc4ce6b2c98.mp3" aria-label="dominant，美音 ˈdɑmənənt：占主导的">dominant</span>地位。两组数据看上去<span class="vocab" role="button" tabindex="0" data-term="identical" data-definition="完全相同的" data-tooltip="美音 /aɪˈdentɪkəl/　完全相同的" data-pronunciation="aɪˈdentɪkəl" data-pronunciation-label="美音" data-audio="319e2ba078f51cfa.mp3" aria-label="identical，美音 aɪˈdentɪkəl：完全相同的">identical</span>，'
assert old_w_18_6 in art18_html, "old_w_18_6 not found"
art18_html = art18_html.replace(old_w_18_6, new_w_18_6)

# ISSUE-18-007: 也不会对任何知名机构盲目 stand in awe of 。 -> 也不会盲目 stand in awe of 任何知名机构。
old_w_18_7 = '她不会<span class="vocab" role="button" tabindex="0" data-term="go so far as to" data-definition="竟然断言" data-tooltip="美式逐词读音 /ˈgoʊ ˈsoʊ ˈfɑr əz tə/　竟然断言" data-pronunciation="ˈgoʊ ˈsoʊ ˈfɑr əz tə" data-pronunciation-label="美式逐词读音" data-audio="f0e653890fb915e6.mp3" aria-label="go so far as to，美式逐词读音 ˈgoʊ ˈsoʊ ˈfɑr əz tə：竟然断言">go so far as to</span>拒绝一切外部来源，也不会对任何知名机构盲目<span class="vocab" role="button" tabindex="0" data-term="stand in awe of" data-definition="对……心怀敬畏" data-tooltip="美式逐词读音 /ˈstænd ɪn ˈɑ əv/　对……心怀敬畏" data-pronunciation="ˈstænd ɪn ˈɑ əv" data-pronunciation-label="美式逐词读音" data-audio="677e133776123195.mp3" aria-label="stand in awe of，美式逐词读音 ˈstænd ɪn ˈɑ əv：对……心怀敬畏">stand in awe of</span>。'
new_w_18_7 = '她不会<span class="vocab" role="button" tabindex="0" data-term="go so far as to" data-definition="竟然断言" data-tooltip="美式逐词读音 /ˈgoʊ ˈsoʊ ˈfɑr əz tə/　竟然断言" data-pronunciation="ˈgoʊ ˈsoʊ ˈfɑr əz tə" data-pronunciation-label="美式逐词读音" data-audio="f0e653890fb915e6.mp3" aria-label="go so far as to，美式逐词读音 ˈgoʊ ˈsoʊ ˈfɑr əz tə：竟然断言">go so far as to</span>拒绝一切外部来源，也不会盲目<span class="vocab" role="button" tabindex="0" data-term="stand in awe of" data-definition="对……心怀敬畏" data-tooltip="美式逐词读音 /ˈstænd ɪn ˈɑ əv/　对……心怀敬畏" data-pronunciation="ˈstænd ɪn ˈɑ əv" data-pronunciation-label="美式逐词读音" data-audio="677e133776123195.mp3" aria-label="stand in awe of，美式逐词读音 ˈstænd ɪn ˈɑ əv：对……心怀敬畏">stand in awe of</span>任何知名机构。'
assert old_w_18_7 in art18_html, "old_w_18_7 not found"
art18_html = art18_html.replace(old_w_18_7, new_w_18_7)

art18_path.write_text(art18_html, encoding='utf-8')
print("Updated articles/18/index.html")

# 3. Modify articles/19/index.html
art19_path = ROOT / 'articles/19/index.html'
art19_html = art19_path.read_text(encoding='utf-8')

# ISSUE-19-001: 然而，在发布 prior 之前的记录里也有类似延误。 -> 然而，早在该版本发布 prior ，记录里就有类似延误。
old_w_19_1 = '然而，在发布<span class="vocab" role="button" tabindex="0" data-term="prior" data-definition="在……之前的；先前的" data-tooltip="美音 /ˈpraɪər/　在……之前的；先前的" data-pronunciation="ˈpraɪər" data-pronunciation-label="美音" data-audio="e5bade0e979cb8cf.mp3" aria-label="prior，美音 ˈpraɪər：在……之前的；先前的">prior</span>之前的记录里也有类似延误。'
new_w_19_1 = '然而，早在该版本发布<span class="vocab" role="button" tabindex="0" data-term="prior" data-definition="在……之前的；先前的" data-tooltip="美音 /ˈpraɪər/　在……之前的；先前的" data-pronunciation="ˈpraɪər" data-pronunciation-label="美音" data-audio="e5bade0e979cb8cf.mp3" aria-label="prior，美音 ˈpraɪər：在……之前的；先前的">prior</span>，记录里就有类似延误。'
assert old_w_19_1 in art19_html, "old_w_19_1 not found"
art19_html = art19_html.replace(old_w_19_1, new_w_19_1)

# ISSUE-19-002: 但也没有哪一种不 improbable 到可以直接排除。 -> 但也没有哪一种 improbable 到可以直接排除。
old_w_19_2 = '但也没有哪一种不<span class="vocab" role="button" tabindex="0" data-term="improbable" data-definition="不大可能的" data-tooltip="美音 /ˌɪˈmprɑbəbəl/　不大可能的" data-pronunciation="ˌɪˈmprɑbəbəl" data-pronunciation-label="美音" data-audio="0baa2d831e5be614.mp3" aria-label="improbable，美音 ˌɪˈmprɑbəbəl：不大可能的">improbable</span>到可以直接排除。'
new_w_19_2 = '但也没有哪一种<span class="vocab" role="button" tabindex="0" data-term="improbable" data-definition="不大可能的" data-tooltip="美音 /ˌɪˈmprɑbəbəl/　不大可能的" data-pronunciation="ˌɪˈmprɑbəbəl" data-pronunciation-label="美音" data-audio="0baa2d831e5be614.mp3" aria-label="improbable，美音 ˌɪˈmprɑbəbəl：不大可能的">improbable</span>到可以直接排除。'
assert old_w_19_2 in art19_html, "old_w_19_2 not found"
art19_html = art19_html.replace(old_w_19_2, new_w_19_2)

# ISSUE-19-003: 耗费 fortune 并中断服务。最 pragmatic 选择是分阶段测试： -> 耗费大笔 fortune 并中断服务。最 pragmatic 的选择是分阶段测试：
old_w_19_3 = '耗费<span class="vocab" role="button" tabindex="0" data-term="fortune" data-definition="一大笔钱" data-tooltip="美音 /ˈfɔrtʃən/　一大笔钱" data-pronunciation="ˈfɔrtʃən" data-pronunciation-label="美音" data-audio="27a0113e9ce8bfd5.mp3" aria-label="fortune，美音 ˈfɔrtʃən：一大笔钱">fortune</span>并中断服务。最<span class="vocab" role="button" tabindex="0" data-term="pragmatic" data-definition="务实的" data-tooltip="美音 /præˈgmætɪk/　务实的" data-pronunciation="præˈgmætɪk" data-pronunciation-label="美音" data-audio="676877cc3daf687e.mp3" aria-label="pragmatic，美音 præˈgmætɪk：务实的">pragmatic</span>选择是分阶段测试：'
new_w_19_3 = '耗费大笔<span class="vocab" role="button" tabindex="0" data-term="fortune" data-definition="一大笔钱" data-tooltip="美音 /ˈfɔrtʃən/　一大笔钱" data-pronunciation="ˈfɔrtʃən" data-pronunciation-label="美音" data-audio="27a0113e9ce8bfd5.mp3" aria-label="fortune，美音 ˈfɔrtʃən：一大笔钱">fortune</span>并中断服务。最<span class="vocab" role="button" tabindex="0" data-term="pragmatic" data-definition="务实的" data-tooltip="美音 /præˈgmætɪk/　务实的" data-pronunciation="præˈgmætɪk" data-pronunciation-label="美音" data-audio="676877cc3daf687e.mp3" aria-label="pragmatic，美音 præˈgmætɪk：务实的">pragmatic</span>的选择是分阶段测试：'
assert old_w_19_3 in art19_html, "old_w_19_3 not found"
art19_html = art19_html.replace(old_w_19_3, new_w_19_3)

# ISSUE-19-004: reassess riəˈses -> ˌriəˈses
old_span_19_4 = 'data-term="reassess" data-definition="重新评估" data-tooltip="美音 /riəˈses/　重新评估" data-pronunciation="riəˈses" data-pronunciation-label="美音" data-audio="b52c009b0b653775.mp3" aria-label="reassess，美音 riəˈses：重新评估"'
new_span_19_4 = 'data-term="reassess" data-definition="重新评估" data-tooltip="美音 /ˌriəˈses/　重新评估" data-pronunciation="ˌriəˈses" data-pronunciation-label="美音" data-audio="b52c009b0b653775.mp3" aria-label="reassess，美音 ˌriəˈses：重新评估"'
assert art19_html.count(old_span_19_4) == 2, f"old_span_19_4 count is {art19_html.count(old_span_19_4)}"
art19_html = art19_html.replace(old_span_19_4, new_span_19_4)

art19_path.write_text(art19_html, encoding='utf-8')
print("Updated articles/19/index.html")

# 4. Modify articles/20/index.html
art20_path = ROOT / 'articles/20/index.html'
art20_html = art20_path.read_text(encoding='utf-8')

# ISSUE-20-001: 议员威胁要用 filibuster 一项 -> 议员威胁要 filibuster 一项
old_w_20_1 = '议会里，一名议员威胁要用<span class="vocab" role="button" tabindex="0" data-term="filibuster" data-definition="用冗长发言阻挠议事" data-tooltip="美音 /ˈfɪləˌbʌstər/　用冗长发言阻挠议事" data-pronunciation="ˈfɪləˌbʌstər" data-pronunciation-label="美音" data-audio="bd8b270769b480f4.mp3" aria-label="filibuster，美音 ˈfɪləˌbʌstər：用冗长发言阻挠议事">filibuster</span>一项限制报道的提案。'
new_w_20_1 = '议会里，一名议员威胁要<span class="vocab" role="button" tabindex="0" data-term="filibuster" data-definition="用冗长发言阻挠议事" data-tooltip="美音 /ˈfɪləˌbʌstər/　用冗长发言阻挠议事" data-pronunciation="ˈfɪləˌbʌstər" data-pronunciation-label="美音" data-audio="bd8b270769b480f4.mp3" aria-label="filibuster，美音 ˈfɪləˌbʌstər：用冗长发言阻挠议事">filibuster</span>一项限制报道的提案。'
assert old_w_20_1 in art20_html, "old_w_20_1 not found"
art20_html = art20_html.replace(old_w_20_1, new_w_20_1)

# ISSUE-20-002: 他的律师谨慎地 equivocation -> 他的律师谨慎地进行 equivocation
old_w_20_2 = '他的律师谨慎地<span class="vocab" role="button" tabindex="0" data-term="equivocation" data-definition="含糊其辞" data-tooltip="美音 /ɪkwɪvəˈkeɪʃən/　含糊其辞" data-pronunciation="ɪkwɪvəˈkeɪʃən" data-pronunciation-label="美音" data-audio="89e434e70db9c912.mp3" aria-label="equivocation，美音 ɪkwɪvəˈkeɪʃən：含糊其辞">equivocation</span>，'
new_w_20_2 = '他的律师谨慎地进行<span class="vocab" role="button" tabindex="0" data-term="equivocation" data-definition="含糊其辞" data-tooltip="美音 /ɪkwɪvəˈkeɪʃən/　含糊其辞" data-pronunciation="ɪkwɪvəˈkeɪʃən" data-pronunciation-label="美音" data-audio="89e434e70db9c912.mp3" aria-label="equivocation，美音 ɪkwɪvəˈkeɪʃən：含糊其辞">equivocation</span>，'
assert old_w_20_2 in art20_html, "old_w_20_2 not found"
art20_html = art20_html.replace(old_w_20_2, new_w_20_2)

# ISSUE-20-003: Ethereum 英语读音 ɪˈθɪəriəm -> 美音 ɪˈθɪriəm
old_span_20_3 = 'data-term="Ethereum" data-definition="以太坊" data-tooltip="英语读音 /ɪˈθɪəriəm/　以太坊" data-pronunciation="ɪˈθɪəriəm" data-pronunciation-label="英语读音" data-audio="b60d7bdd334cd376.mp3" aria-label="Ethereum，英语读音 ɪˈθɪəriəm：以太坊"'
new_span_20_3 = 'data-term="Ethereum" data-definition="以太坊" data-tooltip="美音 /ɪˈθɪriəm/　以太坊" data-pronunciation="ɪˈθɪriəm" data-pronunciation-label="美音" data-audio="b60d7bdd334cd376.mp3" aria-label="Ethereum，美音 ɪˈθɪriəm：以太坊"'
assert art20_html.count(old_span_20_3) == 2, f"old_span_20_3 count is {art20_html.count(old_span_20_3)}"
art20_html = art20_html.replace(old_span_20_3, new_span_20_3)

# ISSUE-20-004: gullible 人 -> gullible 的人
old_w_20_4 = '但不肯把每位客户都说成<span class="vocab" role="button" tabindex="0" data-term="gullible" data-definition="轻信、易受骗的" data-tooltip="美音 /ˈgʌləbəl/　轻信、易受骗的" data-pronunciation="ˈgʌləbəl" data-pronunciation-label="美音" data-audio="ea841b9c9ee4c63a.mp3" aria-label="gullible，美音 ˈgʌləbəl：轻信、易受骗的">gullible</span>人。'
new_w_20_4 = '但不肯把每位客户都说成<span class="vocab" role="button" tabindex="0" data-term="gullible" data-definition="轻信、易受骗的" data-tooltip="美音 /ˈgʌləbəl/　轻信、易受骗的" data-pronunciation="ˈgʌləbəl" data-pronunciation-label="美音" data-audio="ea841b9c9ee4c63a.mp3" aria-label="gullible，美音 ˈgʌləbəl：轻信、易受骗的">gullible</span>的人。'
assert old_w_20_4 in art20_html, "old_w_20_4 not found"
art20_html = art20_html.replace(old_w_20_4, new_w_20_4)

# ISSUE-20-005: 编辑 in terms of 证据的角度评估报道 -> 编辑纯粹 in terms of 证据来评估报道
old_w_20_5 = '编辑<span class="vocab" role="button" tabindex="0" data-term="in terms of" data-definition="从……角度衡量" data-tooltip="美式逐词读音 /ɪn ˈtɜːrmz ˈʌv/　从……角度衡量" data-pronunciation="ɪn ˈtɜːrmz ˈʌv" data-pronunciation-label="美式逐词读音" data-audio="7970fb3b7a816d5a.mp3" aria-label="in terms of，美式逐词读音 ɪn ˈtɜːrmz ˈʌv：从……角度衡量">in terms of</span>证据的角度评估报道，'
new_w_20_5 = '编辑纯粹<span class="vocab" role="button" tabindex="0" data-term="in terms of" data-definition="从……角度衡量" data-tooltip="美式逐词读音 /ɪn ˈtɜːrmz ˈʌv/　从……角度衡量" data-pronunciation="ɪn ˈtɜːrmz ˈʌv" data-pronunciation-label="美式逐词读音" data-audio="7970fb3b7a816d5a.mp3" aria-label="in terms of，美式逐词读音 ɪn ˈtɜːrmz ˈʌv：从……角度衡量">in terms of</span>证据来评估报道，'
assert old_w_20_5 in art20_html, "old_w_20_5 not found"
art20_html = art20_html.replace(old_w_20_5, new_w_20_5)

art20_path.write_text(art20_html, encoding='utf-8')
print("Updated articles/20/index.html")

print("All HTML files updated successfully.")
